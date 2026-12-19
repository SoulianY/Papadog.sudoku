// 와이어프레임 보기 옵션: ?frame = 390×844 + Safe Area 그림, ?noann = 주석 숨김, ?keys = 키 안내 보이기
(function () {
  var q = location.search, c = document.documentElement.classList;
  if (/[?&]frame/.test(q) || (innerWidth >= 600 && matchMedia('(pointer: fine)').matches && !/[?&]noframe/.test(q))) c.add('frame');
  if (/[?&]noann/.test(q)) c.add('noann');
  if (/[?&]keys/.test(q)) c.add('keys');
})();
