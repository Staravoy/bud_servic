<?php
// forms/contact.php
// Надсилає дані форми у Telegram і повертає "OK" для фронтенда

// -------------------- НАЛАШТУВАННЯ --------------------
$BOT_TOKEN = getenv('TG_BOT_TOKEN') ?: '8257338161:AAHj78B9uUxDWT4wCJkrjGYVGG_Ev1MRLTw';
$CHAT_ID   = getenv('TG_CHAT_ID')   ?: '-1003104529144';
// ДОДАТКОВО: для груп потрібно вказувати від’ємний ID, наприклад "-1001234567890"

// Заборонити без JS/AJAX масові виклики з інших сайтів (простий захист)
$allowedOrigins = ['https://your-domain.com', 'http://localhost']; // ← заміни на свої домени
if (isset($_SERVER['HTTP_ORIGIN']) && !in_array($_SERVER['HTTP_ORIGIN'], $allowedOrigins)) {
  header('HTTP/1.1 403 Forbidden'); exit('Forbidden');
}

// -------------------- ВАЛІДАЦІЯ --------------------
function field($key){ return isset($_POST[$key]) ? trim($_POST[$key]) : ''; }

$name    = field('name');
$email   = field('email');
$subject = field('subject');
$message = field('message');

// Honeypot проти ботів (додай приховане поле у форму, якщо хочеш)
// if (!empty(field('website'))) { exit('OK'); }

if ($name === '' || $email === '' || $subject === '' || $message === '') {
  header('HTTP/1.1 400 Bad Request'); exit('Будь ласка, заповніть усі поля.');
}

// -------------------- ФОРМАТ ПОВІДОМЛЕННЯ --------------------
$ip   = $_SERVER['REMOTE_ADDR'] ?? '';
$ua   = $_SERVER['HTTP_USER_AGENT'] ?? '';
$text = "<b>Нова заявка з сайту БудСервіс</b>\n"
      . "👤 <b>Ім’я:</b> " . htmlspecialchars($name, ENT_QUOTES, 'UTF-8') . "\n"
      . "✉️ <b>Email:</b> " . htmlspecialchars($email, ENT_QUOTES, 'UTF-8') . "\n"
      . "🧷 <b>Тема:</b> " . htmlspecialchars($subject, ENT_QUOTES, 'UTF-8') . "\n"
      . "📝 <b>Повідомлення:</b>\n" . htmlspecialchars($message, ENT_QUOTES, 'UTF-8') . "\n\n"
      . "—\n🌐 IP: {$ip}\n📱 UA: {$ua}";

// -------------------- ВІДПРАВКА У TELEGRAM --------------------
$apiUrl = "https://api.telegram.org/bot{$BOT_TOKEN}/sendMessage";
$postData = [
  'chat_id'    => $CHAT_ID,
  'text'       => $text,
  'parse_mode' => 'HTML',
  'disable_web_page_preview' => true
];

$ch = curl_init();
curl_setopt_array($ch, [
  CURLOPT_URL => $apiUrl,
  CURLOPT_POST => true,
  CURLOPT_POSTFIELDS => $postData,
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_CONNECTTIMEOUT => 10,
  CURLOPT_TIMEOUT => 20,
]);
$response = curl_exec($ch);
$err      = curl_error($ch);
$code     = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($err || $code !== 200) {
  header('HTTP/1.1 500 Internal Server Error');
  // Можеш залогувати $response/$err
  exit('Не вдалося надіслати повідомлення. Спробуйте пізніше.');
}

// ВАЖЛИВО: validate.js очікує саме "OK"
exit('OK');
