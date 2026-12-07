/* Juda eski brauzer (ES modules qo'llab-quvvatlanmaydi) uchun oddiy ogohlantirish.
   <script nomodule> orqali yuklanadi — zamonaviy brauzerlar bu faylni umuman yuklamaydi. */
(function () {
  var msg = "Brauzeringiz juda eski — UncertaintyCalc to'g'ri ishlamasligi mumkin. Iltimos, brauzerni yangilang. / " +
            "Ваш браузер устарел — обновите его. / Your browser is outdated — please update it.";
  var d = document.createElement('div');
  d.setAttribute('role', 'alert');
  /* XAV-01 istisnosi: bu fayl ES modullarisiz, juda eski brauzerda ishlaydi — CSS fayllari yuklanmagan yoki tokenlar (var(--…))
     qo'llab-quvvatlanmasligi mumkin, shuning uchun sinf emas, alohida CSSOM xossalari (CSP `style-src 'self'` CSSOM ni bloklamaydi;
     `cssText` va setAttribute('style') ishlatilmaydi). Qattiq rang o'rniga tizim ranglari (Mark / MarkText; ularni bilmaydigan
     brauzerda e'lon tashlab yuboriladi va oldingi qatordagi Canvas / CanvasText yoki brauzer standarti qoladi). */
  var st = d.style;
  st.position = 'fixed'; st.top = '0'; st.left = '0'; st.right = '0'; st.zIndex = '99999';
  st.padding = '12px'; st.font = '14px sans-serif'; st.textAlign = 'center';
  st.backgroundColor = 'Canvas'; st.color = 'CanvasText';
  st.backgroundColor = 'Mark'; st.color = 'MarkText';
  st.borderBottom = '2px solid';
  d.appendChild(document.createTextNode(msg));
  function add() { document.body.appendChild(d); }
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
})();
