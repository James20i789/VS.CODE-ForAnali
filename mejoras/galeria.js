'use strict';

const photoDialog = document.getElementById('photo-dialog');
const fullPhoto = photoDialog.querySelector('img');
const caption = document.getElementById('photo-caption');
let photoTrigger;

for (const photo of document.querySelectorAll('#gal img')) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'photo-trigger';
  button.setAttribute('aria-label', `Ampliar foto: ${photo.alt}`);
  button.setAttribute('aria-haspopup', 'dialog');
  photo.before(button);
  button.append(photo);

  button.addEventListener('click', () => {
    fullPhoto.src = photo.currentSrc || photo.src;
    fullPhoto.alt = photo.alt;
    caption.textContent = photo.dataset.cap || '';
    photoTrigger = button;
    photoDialog.showModal();
  });
}

photoDialog.addEventListener('close', () => {
  fullPhoto.removeAttribute('src');
  photoTrigger?.focus();
});
