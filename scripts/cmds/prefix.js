const fs = require("fs-extra");
const axios = require("axios");
const path = require("path");
const { utils } = global;

const spamTracker = new Map();

const ayanokojiImages = [
  "https://i.ibb.co/wr31FjZ3/475620c64d3a.jpg",
  "https://i.ibb.co/1f5D4zb8/8fd05ccdc92f.jpg",
  "https://i.ibb.co/8Dj24zQh/2ce27ae15197.jpg",
  "https://i.ibb.co/GQh01mXf/591942835a21.jpg",
  "https://i.ibb.co/62gvNxG/68a5f7ffe273.jpg"
];

// 50 répliques uniques style Kiyotaka Ayanokōji
const normalAyanokojiReplies = [
  "%1. Voici l'information que tu cherches :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Tu demandes le préfixe, %1 ? Ce n'est pas difficile à retenir.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Les outils sont inutiles si on ne sait pas les utiliser, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Voici les paramètres actuels, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Je ne cherche pas à me faire remarquer, %1. Prends juste ceci :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Une donnée simple. Mémorise-la, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "%1, la réponse se trouve ici.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Je suppose que tu as besoin de ça, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Rien d'extraordinaire, juste le préfixe, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Ne perds pas de temps inutilement, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Voici ce que le système renvoie pour toi, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "La logique voudrait que tu connaisses déjà ceci, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "%1. Voici le préfixe. Fais-en bon usage.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Un pion utile a besoin d'instructions claires, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Tout ce qui compte, c'est le résultat final, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Tu peux exécuter tes commandes avec ceci, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Je vais te donner cette info une fois, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Regarde attentivement, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "L'efficacité commence par connaître les bases, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "C'est noté juste en dessous, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Il n'y a aucune ambiguïté ici, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "%1, voici la clé d'accès aux fonctions.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Ne sous-estime pas l'importance d'un détail, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "L'information est brute et exacte, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Je réponds uniquement parce que la requête est valide, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Tiens, %1. Essaie de ne pas l'oublier.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Si tu veux utiliser le bot, passe par là, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "C'est une question banale, %1. Voici la réponse.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Peu importe qui je suis, %1. Voici ton préfixe.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Considère ceci comme un rappel nécessaire, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Les règles du système sont simples, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "%1. Accès configuré comme suit :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Inutile de chercher plus loin, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "L'observation suffit à éviter ce genre de question, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Voici les coordonnées exactes, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Utilise ces préfixes correctement, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Je préfère rester discret, mais voici l'info, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Rappelle-toi de cette configuration, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Tout est sous contrôle, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Je te transmets les données du groupe, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Le système répond normalement, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Ceci devrait suffire à ta requête, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Une erreur d'attention est vite arrivée, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Rien ne sert de se précipiter, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Lis simplement les lignes suivantes, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "%1, voici les préfixes enregistrés.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "La maîtrise commence par la compréhension du préfixe, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Tu n'auras pas besoin de me le redemander, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Voici le résumé des accès, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4.",
  "Fin de la requête, %1.\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nSystème actif : %4."
];

const spamLevel1Replies = [
  "%1. Je viens de te donner l'information quelques lignes plus haut.",
  "Ta capacité de rétention semble limitée, %1. Remonte le fil.",
  "Répéter la même question n'en changera pas la réponse, %1.",
  "Une erreur d'inattention, %1 ? Lis ce qui est déjà affiché."
];

const spamLevel2Replies = [
  "%1, ton comportement devient irrationnel. L'information n'a pas bougé.",
  "Tu testes ma patience ou tu es réellement incapable de lire un écran, %1 ?",
  "Si tu continues ainsi, je devrai te classer parmi les éléments inutiles, %1.",
  "Les personnes incapables de traiter une donnée simple finissent toujours par être éliminées, %1.",
  "Arrête ce bruit inutile, %1. Tu perds ton temps et celui du groupe.",
  "Je n'ai pas d'émotions, mais ta répétition est objectivement médiocre, %1."
];

const spamLevel4Replies = [
  "%1. Tu es officiellement une perte de temps. Fin de la transmission.",
  "La stupidité a ses limites, %1, et tu viens de les franchir.",
  "Je ne gaspillerai plus une seule ligne de code pour toi, %1.",
  "Considère-toi comme ignoré, %1. Ton utilité dans ce groupe est nulle."
];

function formatLayout(title, body) {
  return (
    `╭───〖 ${title} 〗───⬣\n` +
    `│\n` +
    body.split('\n').map(line => `│  ${line}`).join('\n') + `\n` +
    `│\n` +
    `╰──────────────────⬣`
  );
}

module.exports = {
  config: {
    name: "prefix",
    version: "2.9",
    author: "CRIMSON (Ayanokōji Mode)",
    countDown: 5,
    role: 0,
    description: "Changer le préfixe de commande du bot dans votre groupe ou dans tout le système",
    category: "config",
    guide: {
      fr: "   {pn} <nouveau préfixe> : change le préfixe dans votre groupe\n"
        + "   {pn} <nouveau préfixe> -g : change le préfixe dans tout le système (admin bot)\n"
        + "   {pn} reset : réinitialise le préfixe du groupe"
    }
  },

  langs: {
    vi: {
      reset: "Đã reset prefix của bạn về mặc định: %1",
      onlyAdmin: "Chỉ admin mới có thể thay đổi prefix hệ thống bot",
      confirmGlobal: "Vui lòng thả cảm xúc bất kỳ vào tin nhắn này để xác nhận thay đổi prefix của toàn bộ hệ thống bot",
      confirmThisThread: "Vui lòng thả cảm xúc bất kỳ vào tin nhắn này để xác nhận thay đổi prefix trong nhóm chat của bạn",
      successGlobal: "Đã thay đổi prefix hệ thống bot thành: %1",
      successThisThread: "Đã thay đổi prefix trong nhóm chat của bạn thành: %1"
    },
    en: {
      reset: "Your prefix reset to default: %1",
      onlyAdmin: "Only admin can change prefix of system bot",
      confirmGlobal: "Please react to this message to confirm change prefix of system bot",
      confirmThisThread: "Please react to this message to confirm change prefix in your box chat",
      successGlobal: "Changed prefix of system bot to: %1",
      successThisThread: "Changed prefix in your box chat to: %1"
    },
    fr: {
      reset: "Préfixe réinitialisé : %1",
      onlyAdmin: "Seul un admin bot peut changer le préfixe du système.",
      confirmGlobal: "Réagissez à ce message pour confirmer le changement global.",
      confirmThisThread: "Réagissez à ce message pour confirmer le changement dans ce groupe.",
      successGlobal: "Préfixe système changé en : %1",
      successThisThread: "Préfixe du groupe changé en : %1"
    }
  },

  onStart: async function ({ message, role, args, commandName, event, threadsData, getLang }) {
    if (!args[0])
      return message.SyntaxError();

    if (args[0] === 'reset') {
      await threadsData.set(event.threadID, null, "data.prefix");
      return message.reply(formatLayout("RÉINITIALISATION", getLang("reset", global.GoatBot.config.prefix)));
    }

    const newPrefix = args[0];
    const formSet = {
      commandName,
      author: event.senderID,
      newPrefix
    };

    if (args[1] === "-g") {
      if (role < 2) return message.reply(formatLayout("ACCÈS REFUSÉ", getLang("onlyAdmin")));
      formSet.setGlobal = true;
    } else {
      formSet.setGlobal = false;
    }

    const confirmText = args[1] === "-g" ? getLang("confirmGlobal") : getLang("confirmThisThread");
    return message.reply(formatLayout("CONFIRMATION", confirmText), (err, info) => {
      formSet.messageID = info.messageID;
      global.GoatBot.onReaction.set(info.messageID, formSet);
    });
  },

  onReaction: async function ({ message, threadsData, event, Reaction, getLang }) {
    const { author, newPrefix, setGlobal } = Reaction;
    if (event.userID !== author) return;

    if (setGlobal) {
      global.GoatBot.config.prefix = newPrefix;
      fs.writeFileSync(global.client.dirConfig, JSON.stringify(global.GoatBot.config, null, 2));
      return message.reply(formatLayout("SUCCÈS GLOBAL", getLang("successGlobal", newPrefix)));
    } else {
      await threadsData.set(event.threadID, newPrefix, "data.prefix");
      return message.reply(formatLayout("SUCCÈS GROUPE", getLang("successThisThread", newPrefix)));
    }
  },

  onChat: async function ({ event, message, usersData }) {
    if (event.body && event.body.toLowerCase() === "prefix") {
      const userId = event.senderID;
      const key = `${event.threadID}_${userId}`;
      const userName = await usersData.getName(userId);
      const realBotName = global.GoatBot.config.nickNameBot || global.GoatBot.config.nameBot || "AYANOKŌJI BOT";

      let userData = spamTracker.get(key) || { count: 0, timer: null };

      if (userData.timer) clearTimeout(userData.timer);
      userData.timer = setTimeout(() => spamTracker.delete(key), 30000);

      userData.count += 1;
      spamTracker.set(key, userData);

      let rawReply = "";
      let title = "KIYOTAKA AYANOKŌJI";

      // Premier appel : Envoi avec image
      if (userData.count === 1) {
        const randomImgUrl = ayanokojiImages[Math.floor(Math.random() * ayanokojiImages.length)];
        const globalPrefix = global.GoatBot.config.prefix || "/";
        const threadPrefix = utils.getPrefix(event.threadID) || globalPrefix;
        const template = normalAyanokojiReplies[Math.floor(Math.random() * normalAyanokojiReplies.length)];

        rawReply = template
          .replace(/%1/g, userName)
          .replace(/%2/g, globalPrefix)
          .replace(/%3/g, threadPrefix)
          .replace(/%4/g, realBotName);

        title = "SYSTÈME — PREFIX";
        return sendResponse(message, formatLayout(title, rawReply), randomImgUrl);
      }

      // En cas de spam (count > 1) : Envoi de texte uniquement sans image
      if (userData.count === 2) {
        const template = spamLevel1Replies[Math.floor(Math.random() * spamLevel1Replies.length)];
        rawReply = template.replace(/%1/g, userName);
        title = "RAPPEL";
      } 
      else if (userData.count === 3 || userData.count === 4) {
        const template = spamLevel2Replies[Math.floor(Math.random() * spamLevel2Replies.length)];
        rawReply = template.replace(/%1/g, userName);
        title = "AVERTISSEMENT";
      } 
      else {
        const template = spamLevel4Replies[Math.floor(Math.random() * spamLevel4Replies.length)];
        rawReply = template.replace(/%1/g, userName);
        title = "FIN DE TRANSMISSION";
      }

      return message.reply(formatLayout(title, rawReply));
    }
  }
};

async function sendResponse(message, text, imgUrl) {
  const cachePath = path.join(__dirname, "cache", `prefix_${Date.now()}.jpg`);
  try {
    await fs.ensureDir(path.join(__dirname, "cache"));

    const response = await axios({
      method: "GET",
      url: imgUrl,
      responseType: "stream",
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36"
      }
    });

    const writer = fs.createWriteStream(cachePath);
    response.data.pipe(writer);

    await new Promise((resolve, reject) => {
      writer.on("finish", resolve);
      writer.on("error", reject);
    });

    const sentMessage = await message.reply({
      body: text,
      attachment: fs.createReadStream(cachePath)
    });

    if (fs.existsSync(cachePath)) {
      fs.unlinkSync(cachePath);
    }

    return sentMessage;
  } catch (e) {
    if (fs.existsSync(cachePath)) {
      fs.unlinkSync(cachePath);
    }
    console.error("Erreur envoi image:", e.message);
    return message.reply(text);
  }
}
