const fileInput = document.querySelector('#imageFile');
const previewWrap = document.querySelector('#previewWrap');
const preview = document.querySelector('#preview');
const fileName = document.querySelector('#fileName');
const hint = document.querySelector('#hint');
const lensButton = document.querySelector('#googleLens');
const bingButton = document.querySelector('#bingVisual');
let previewUrl = '';

function clearSelection() {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = '';
  fileInput.value = '';
  preview.removeAttribute('src');
  previewWrap.hidden = true;
  hint.textContent = 'पहले अपनी या ऐसी तस्वीर चुनें जिसे खोजने की आपको अनुमति है।';
}
fileInput.addEventListener('change', () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    clearSelection();
    hint.textContent = 'कृपया JPG, PNG या WEBP फोटो चुनें।';
    return;
  }
  if (file.size > 12 * 1024 * 1024) {
    clearSelection();
    hint.textContent = 'फोटो 12 MB से छोटी चुनें।';
    return;
  }
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(file);
  preview.src = previewUrl;
  fileName.textContent = file.name;
  previewWrap.hidden = false;
  hint.textContent = 'फोटो आपके browser में preview हो रही है। अब search provider खोलें और वहाँ यही फोटो चुनें।';
});
document.querySelector('#clearImage').addEventListener('click', clearSelection);

function openProvider(url) {
  if (!fileInput.files?.length) {
    hint.textContent = 'पहले फोटो चुनें, फिर search provider खोलें।';
    fileInput.focus();
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
  hint.textContent = 'Search page खुल गया है। वहाँ Upload / camera icon से अपनी चुनी हुई फोटो चुनें। UJ AI ने फोटो upload नहीं की है।';
}
lensButton.addEventListener('click', () => openProvider('https://lens.google.com/'));
bingButton.addEventListener('click', () => openProvider('https://www.bing.com/visualsearch'));
window.addEventListener('pagehide', () => {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
});