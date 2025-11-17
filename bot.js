const TelegramBot = require('node-telegram-bot-api');
const math = require('mathjs');
const axios = require('axios'); 

// токен
const TOKEN = '8089410864:AAHAAUG6p8RFl54uNQdT_juaWggT7fcPTBY'; 

// URL для API курсов валют 
const EXCHANGE_RATE_API_BASE = 'https://api.exchangerate-api.com/v4/latest/'; 

const bot = new TelegramBot(TOKEN, {polling: true});

// Выражения для парсинга
const CURRENCY_REGEX = /^(\d+(\.\d+)?)\s*([a-zA-Z]{3})\s+to\s+([a-zA-Z]{3})$/i;
const CALC_REGEX = /^[\d\s\.\+\-\*\/\(\)]+$/; 

//Получение курса валют  и конвертация
async function convertCurrency(amount, fromCurrency, toCurrency, chatId) {
    try {
        const base = fromCurrency.toUpperCase();
        const target = toCurrency.toUpperCase();

        const url = `${EXCHANGE_RATE_API_BASE}${base}`;
        
        console.log(`Запрос к API: ${url}`);
        
        const response = await axios.get(url);
        const data = response.data; 
        
        if (!data.rates || !data.rates[target]) {
            if (data.error) {
                 throw new Error(`API Error: ${data.error}`);
            }
            throw new Error(`Не удалось найти курс для целевой валюты ${target}.`);
        }

        const rate = data.rates[target];
        const result = amount * rate;
        
        let date = 'неизвестна';
        if (data.time_last_updated) {
            date = new Date(data.time_last_updated * 1000).toLocaleDateString('ru-RU');
        } else if (data.date) {
            date = data.date;
        }

        const responseText = 
            `💰 **Конвертация валют**:\n` +
            `${amount} ${base} = **${result.toFixed(2)} ${target}**\n` +
            `(Курс: 1 ${base} = ${rate.toFixed(4)} ${target} на ${date})`;

        bot.sendMessage(chatId, responseText, { parse_mode: 'Markdown' });

    } catch (error) {
        // Ошибка
        console.error("Ошибка при конвертации валют:", error.message);
        
        bot.sendMessage(chatId, 
            `❌ **Ошибка конвертации:**\n` +
            `Не удалось получить курс. Убедитесь, что коды валют (3 буквы, например, USD, EUR) введены верно. (Техническая ошибка: ${error.message.split('\n')[0]})`
        );
    }
}

//Вычисление математического выражения
function calculateExpression(expression, chatId) {
    try {
        const result = math.evaluate(expression);

        if (typeof result === 'number' && isFinite(result)) {
            const responseText = 
                `🔢 **Математический расчет**:\n` +
                `${expression} = **${result}**`;
            
            bot.sendMessage(chatId, responseText, { parse_mode: 'Markdown' });
        } else {
            throw new Error("Неверный результат расчета.");
        }

    } catch (error) {
        console.error("Ошибка при расчете:", error.message);
        bot.sendMessage(chatId, 
            `❌ **Ошибка расчета:**\n` +
            `Не удалось вычислить выражение. Проверьте правильность записи.`
        );
    }
}

// Обработка сообщений

bot.on('message', (msg) => {
    const chatId = msg.chat.id;
    const text = msg.text ? msg.text.trim() : '';

    if (!text) return;

    // Обработка команд /start и /help
    if (text === '/start' || text === '/help') {
        const helpText = 
            '🤖 **Крутой конвертер и калькулятор**\n\n' +
            'Я умею выполнять две основные функции:\n\n' +
            '**💰 Конвертация валют:**\n' +
            'Формат: `<Сумма> <КОД1> to <КОД2>`\n' +
            '**Пример:** `100 USD to EUR`\n\n' +
            '**🔢 Математический расчет:**\n' +
            'Отправьте математическое выражение.\n' +
            '**Пример:** `(15 + 7) * 2 / 0.5`';

        bot.sendMessage(chatId, helpText, { parse_mode: 'Markdown' });
        return;
    }

    // Парсинг конвертации валют
    const currencyMatch = text.match(CURRENCY_REGEX);

    if (currencyMatch) {
        const amount = parseFloat(currencyMatch[1]);
        const from = currencyMatch[3];
        const to = currencyMatch[4];

        convertCurrency(amount, from, to, chatId);
        return;
    }

    // Парсинг математического расчета
    if (text.match(CALC_REGEX)) {
        calculateExpression(text, chatId);
        return;
    }

    // Нераспознанное сообщение
    bot.sendMessage(chatId, 
        '🤔 **Неизвестный формат.**\n' +
        'Напишите /help, чтобы увидеть примеры команд.', 
        { parse_mode: 'Markdown' });
});

console.log('🎉 Бот запущен...');