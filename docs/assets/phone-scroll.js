(function () {
  document.querySelectorAll('.phone-scroll').forEach(function (box) {
    var v = box.querySelector('.ps-view'); if (!v) return;
    var check = function () { box.classList.toggle('at-end', v.scrollTop + v.clientHeight >= v.scrollHeight - 8); };
    v.addEventListener('scroll', check, { passive: true });
    var img = v.querySelector('img'); if (img && !img.complete) img.addEventListener('load', check);
    check();
  });
})();
