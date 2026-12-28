
let booklang='ru-RU'

const contentEl = document.getElementById('bookContent');

if (contentEl) {
initReader();
}

async function initReader() {
const params = new URLSearchParams(location.search);
const bookId = params.get('book');

if (!bookId) {
contentEl.innerHTML = '<p>Книга не указана. <a href="index.html">На главную</a></p>';
return;
}

try {
const manifestRes = await fetch('books/manifest.json');
if (!manifestRes.ok) throw new Error('manifest.json не найден');
const books = await manifestRes.json();

const meta = books.find(b => b.id === bookId);
if (!meta) throw new Error(`Книга с id "${bookId}" не найдена`);
bookLang=meta.lang || 'ru-RU';

const textRes = await fetch('books/' + meta.file);
if (!textRes.ok) throw new Error(`Файл books/${meta.file} не найден`);
const text = await textRes.text();

document.title = meta.title;

// 1. Разбиваем текст на абзацы (по пустым строкам)
const paragraphs = text
.split(/\n\s*\n/)
.map(p => p.trim())
.filter(Boolean);
// 2. Оборачиваем каждое слово в <span>, сохраняя абзацы
const htmlParagraphs = paragraphs.map(p => {
// Сначала очищаем текст от HTML-тегов (на всякий случай)
const safeText = escapeHtml(p);

// Регулярное выражение ищет слова (буквы/цифры) и оборачивает их в тег <span>
// Все пробелы и знаки препинания остаются на своих местах
const wrappedText = safeText.replace(/([a-zA-Zа-яА-ЯёЁ0-9]+)/g, '<span class="clickable-word">$1</span>');

// Возвращаем готовый абзац
return `<p>${wrappedText}</p>`;
}).join('');

// 3. Выводим на страницу
contentEl.innerHTML = `<h2>${escapeHtml(meta.title)}</h2>` + htmlParagraphs;

// 4. Размер шрифта
const size = parseInt(localStorage.getItem('fontSize')) || 18;
contentEl.style.fontSize = size + 'px';

document.getElementById('fontPlus').addEventListener('click', () => changeSize(2));
document.getElementById('fontMinus').addEventListener('click', () => changeSize(-2));

// 5. Включаем озвучку по клику на слово
initClickToSpeak();

} catch (err) {
contentEl.innerHTML = `<p style="color:red">Ошибка: ${err.message}</p>`;
}
}

function changeSize(delta) {
const current = parseInt(localStorage.getItem('fontSize')) || 18;
const next = Math.min(30, Math.max(12, current + delta));
localStorage.setItem('fontSize', next);
contentEl.style.fontSize = next + 'px';
}

function escapeHtml(str) {
return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function initClickToSpeak() {
if (!('speechSynthesis' in window)) {
console.warn('Ваш браузер не поддерживает озвучку текста.');
return;
}

const synth = window.speechSynthesis;
const words = document.querySelectorAll('.clickable-word');

words.forEach(span => {
span.addEventListener('click', (e) => {
//oстановка предыдущей озвучки
synth.cancel();

//подсветка
document.querySelectorAll('.clickable-word').forEach(el => el.classList.remove('reading'));

const wordToSpeak = span.textContent + '\u200B.\u00A0';
const utterance = new SpeechSynthesisUtterance(wordToSpeak);
utterance.lang = bookLang;
utterance.rate = 1;
const voices=window.speechSynthesis.getVoices();
const targetLang='bookLang'
const googleVoice=voices.find(voice =>
    voice.name.includes('Google') &&
voice.lang==targetLang
);


if (googleVoice) {
    utterance.voice=googleVoice;
}

//для подсветки
span.classList.add('reading');

//убираем подсветку(прочитано)
utterance.onend = () => {
span.classList.remove('reading');
};

//убираем подсветку(ошибка)
utterance.onerror = () => {
span.classList.remove('reading');
};

synth.speak(utterance);
});
});
}