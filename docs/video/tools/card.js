/* Video sarlavha kartasi: matn URL parametrlaridan (textContent — HTML emas). */
const q = new URLSearchParams(location.search);
for (const k of ['kicker', 'title', 'sub']) document.getElementById(k).textContent = q.get(k) || '';
document.documentElement.lang = q.get('lang') || 'uz';
