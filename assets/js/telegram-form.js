// assets/js/telegram-form.js
(() => {
  // ==== КОНФІГ (ЗАМІНИ НА СВОЄ) ====
  const BOT_TOKEN = '8257338161:AAHj78B9uUxDWT4wCJkrjGYVGG_Ev1MRLTw';     // напр. 1234567890:AA... 
  const CHAT_ID   = '-1003104529144';       // напр. -1001234567890 (для каналу) або 123456789 (особистий)
  const PARSE_MODE = 'HTML';                          // або 'MarkdownV2'

  // ==== ДОПОМОЖНІ ====
  const $ = (sel, root = document) => root.querySelector(sel);
  const on = (el, ev, fn) => el && el.addEventListener(ev, fn);
  const encode = (obj) =>
    Object.entries(obj)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&');

  const form = $('#tg-form');
  if (!form) return;

  const loadingEl = $('.loading', form);
  const errorEl   = $('.error-message', form);
  const sentEl    = $('.sent-message', form);
  const submitBtn = $('button[type="submit"]', form);

  // Візуальні стани як у php-email-form
  const setState = ({ loading = false, error = '', sent = false }) => {
    if (loadingEl) loadingEl.style.display = loading ? 'block' : 'none';
    if (errorEl)   errorEl.style.display   = error ? 'block' : 'none';
    if (errorEl)   errorEl.textContent     = error || '';
    if (sentEl)    sentEl.style.display    = sent ? 'block' : 'none';
    if (submitBtn) submitBtn.disabled      = loading;
  };

  const buildMessage = (data) => {
    // Збираємо красивий паспорт-запит
    const lines = [
      '<b>Нова заявка з сайту БудСервіс</b>',
      '',
      `<b>Ім’я:</b> ${data.name}`,
      `<b>Email:</b> ${data.email}`,
      `<b>Тема:</b> ${data.subject}`,
      '',
      `<b>Повідомлення:</b>`,
      `${data.message}`
    ];
    // Можна додати час/URL сторінки
    lines.push('', `<b>Джерело:</b> ${location.href}`);
    return lines.join('\n');
  };

  const sendToTelegram = async (text) => {
    const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
    const payload = {
      chat_id: CHAT_ID,
      text,
      parse_mode: PARSE_MODE,
      disable_web_page_preview: true
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: encode(payload)
    });

    if (!res.ok) {
      const t = await res.text().catch(() => '');
      throw new Error(`Telegram error ${res.status}: ${t}`);
    }
    return res.json();
  };

  on(form, 'submit', async (e) => {
    e.preventDefault();

    // Honeypot
    const honey = $('[name="website"]', form);
    if (honey && honey.value.trim() !== '') {
      // бот заповнив — тихо ігноруємо як успіх
      setState({ loading: false, error: '', sent: true });
      form.reset();
      return;
    }

    const formData = new FormData(form);
    const data = {
      name:    (formData.get('name')    || '').toString().trim(),
      email:   (formData.get('email')   || '').toString().trim(),
      subject: (formData.get('subject') || '').toString().trim(),
      message: (formData.get('message') || '').toString().trim()
    };

    // Валідація базова
    if (!data.name || !data.email || !data.subject || !data.message) {
      setState({ loading: false, error: 'Будь ласка, заповніть усі поля.' });
      return;
    }

    setState({ loading: true, error: '', sent: false });

    try {
      const text = buildMessage(data);
      await sendToTelegram(text);
      setState({ loading: false, error: '', sent: true });
      form.reset();
    } catch (err) {
      console.error(err);
      setState({
        loading: false,
        error: 'Не вдалося надіслати повідомлення. Спробуйте ще раз або напишіть нам напряму у Telegram.'
      });
    }
  });
})();
