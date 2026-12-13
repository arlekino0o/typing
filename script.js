const sample = document.querySelector('#sample');
const typing = document.querySelector('#typing');
const restartButton = document.querySelector('button');
const timeLabel = document.querySelector('#time');
const speedLabel = document.querySelector('#speed');
const accuracyLabel = document.querySelector('#accuracy');
const bestLabel = document.querySelector('#best');
const statusLabel = document.querySelector('#status');

let dictionary = [];
let targetText = '';
let startTime = null;
let timerId;

const previousBest = localStorage.getItem('typeRushBest');
if (previousBest !== null && localStorage.getItem('typingBest') === null) {
  localStorage.setItem('typingBest', previousBest);
}
let bestScore = Number(localStorage.getItem('typingBest'));
if (bestScore > 0) bestLabel.textContent = bestScore + ' WPM';

function generateText() {
  const availableWords = [...dictionary];
  const selectedWords = [];
  for (let count = 0; count < 20; count++) {
    const index = Math.floor(Math.random() * availableWords.length);
    selectedWords.push(availableWords.splice(index, 1)[0]);
  }
  return selectedWords.join(' ');
}

function restartTest() {
  clearInterval(timerId);
  startTime = null;
  timeLabel.textContent = '00:00';
  speedLabel.textContent = '—';
  accuracyLabel.textContent = '—';
  statusLabel.textContent = '20 слов';
  targetText = generateText();
  sample.replaceChildren();
  for (const character of targetText) {
    const letter = document.createElement('span');
    letter.textContent = character;
    sample.append(letter);
  }
  sample.firstChild.className = 'current';
  typing.value = '';
  typing.disabled = false;
  typing.readOnly = false;
  restartButton.disabled = false;
  typing.focus({ preventScroll: true });
}

function updateTimer() {
  const seconds = Math.floor((performance.now() - startTime) / 1000);
  const minutesPart = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secondsPart = String(seconds % 60).padStart(2, '0');
  timeLabel.textContent = minutesPart + ':' + secondsPart;
}

function checkInput() {
  const typedText = typing.value;
  if (startTime === null && typedText.length > 0) {
    startTime = performance.now();
    timerId = setInterval(updateTimer, 200);
  }

  const words = targetText.split(' ');
  const typedWords = typedText.trimStart().split(/\s+/);
  const lastIndex = words.length - 1;
  let correctCount = 0;
  let extraCount = 0;
  let position = 0;

  sample.querySelectorAll('.extra').forEach(letter => letter.remove());
  const letters = Array.from(sample.children);
  letters.forEach(letter => letter.className = '');

  for (let index = 0; index < Math.min(words.length, typedWords.length); index++) {
    const word = words[index];
    const typed = typedWords[index];
    const completed = index < typedWords.length - 1;
    let offset = 0;

    for (let char = 0; char < typed.length; char++) {
      const letter = letters[position + offset];
      if (typed[char] === word[offset]) {
        letter.className = 'correct';
        correctCount++;
      } else if (offset >= word.length ||
                 (typed[char + 1] === word[offset] && typed.length > word.length)) {

        const extra = document.createElement('span');
        extra.className = 'wrong extra';
        extra.textContent = typed[char];
        if (letter) letter.before(extra);
        else sample.append(extra);
        extraCount++;
        continue;
      } else if (typed[char] === word[offset + 1] && completed && typed.length < word.length) {
        letter.className = 'wrong';
        offset++;
        letters[position + offset].className = 'correct';
        correctCount++;
      } else {
        letter.className = 'wrong';
      }
      offset++;
    }

    if (!completed) {
      letters[position + offset]?.classList.add('current');
      break;
    }
    while (offset < word.length) letters[position + offset++].className = 'wrong';
    position += word.length;
    if (index < lastIndex) {
      letters[position++].className = 'correct';
      correctCount++;
    }
  }

  statusLabel.textContent = 'Слово ' + Math.min(typedWords.length, words.length) + ' из ' + words.length;
  if (typedWords.length > words.length || typedWords[lastIndex]?.length >= words[lastIndex].length) {
    showResults(correctCount, extraCount);
  }
}

function showResults(correctCount, extraCount) {
  clearInterval(timerId);
  updateTimer();
  typing.readOnly = true;
  const minutes = Math.max(performance.now() - startTime, 1) / 60000;

  const speed = Math.round(correctCount / 5 / minutes);
  speedLabel.textContent = speed;
  accuracyLabel.textContent = Math.round(correctCount / (targetText.length + extraCount) * 100) + '%';
  statusLabel.textContent = 'Тест завершён';

  if (speed > bestScore) {
    bestScore = speed;
    bestLabel.textContent = bestScore + ' WPM';
    statusLabel.textContent = 'Новый рекорд!';
    localStorage.setItem('typingBest', bestScore);
  }
}

typing.addEventListener('input', checkInput);
typing.addEventListener('paste', event => event.preventDefault());
typing.addEventListener('drop', event => event.preventDefault());
restartButton.addEventListener('click', restartTest);

fetch('./words.json')
  .then(response => {
    if (!response.ok) throw new Error('Словарь недоступен');
    return response.json();
  })
  .then(words => {
    dictionary = words;
    restartTest();
  })
  .catch(error => {
    console.error(error);
    sample.textContent = 'Не удалось загрузить слова :(';
  });
