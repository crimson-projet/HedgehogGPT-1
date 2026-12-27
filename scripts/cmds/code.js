module.exports = {
  config: {
    name: "code",
    aliases: ["codex", "kiyocode"],
    version: "1.0.0",
    author: "CRIMSON",
    editor: "Kiyotaka Edition",
    countDown: 3,
    role: 2,
    description: {
      fr: "Assistant technique, génération/modification de commandes et surveillance live."
    },
    category: "owner",
    guide: {
      fr: "{pn} <question|prompt>\n{pn} create <nom> <desc>\n{pn} edit <nom> <modif>\n{pn} live <on|off|auto|ask>"
    }
  },

  onStart: async function ({ api, event, message, args, usersData, commandName }) {
    const uid = String(event.senderID);
    const sub = (args[0] || "").toLowerCase();

    if (sub === "live") {
      liveEnv = { api, usersData };
      const modeArg = (args[1] || "").toLowerCase();
      if (modeArg === "off") {
        live.enabled = false;
        unwrapCommands();
        saveLive();
        return message.reply("── KIYOTAKA ──\nSurveillance désactivée.");
      }
      if (modeArg === "auto" || modeArg === "ask") {
        live.mode = modeArg;
      }
      live.enabled = true;
      live.threadID = event.threadID;
      saveLive();
      const count = wrapCommands();
      return message.reply(
        `── KIYOTAKA ──\nSurveillance active (mode : ${live.mode}). Fonctions enveloppées : ${count}.`
      );
    }

    if (sub === "pull") {
      const res = await gitPull();
      return message.reply(`── KIYOTAKA ──\n${res.ok ? "OK" : "ÉCHEC"} : ${res.out}`);
    }

    if (sub === "create") {
      const name = (args[1] || "").toLowerCase();
      const desc = args.slice(2).join(" ").trim();
      if (!NAME_RE.test(name) || !desc) {
        return message.reply("── KIYOTAKA ──\nUsage : code create <nom> <description>");
      }
      const gen = await generate(createPrompt(name, desc), name);
      if (!gen.ok) {
        return message.reply(`── KIYOTAKA ──\nÉchec : ${gen.error}`);
      }
      const applied = applyCode(name, gen.code, { api, usersData });
      return message.reply(
        `── KIYOTAKA ──\nCommande « ${name} » générée. État : ${applied.state}.`
      );
    }

    if (sub === "edit") {
      const name = (args[1] || "").toLowerCase();
      const req = args.slice(2).join(" ").trim();
      const file = fileOf(name);
      if (!NAME_RE.test(name) || !req || !fs.existsSync(file)) {
        return message.reply("── KIYOTAKA ──\nUsage : code edit <nom> <modification>");
      }
      const oldCode = fs.readFileSync(file, "utf8");
      const gen = await generate(editPrompt(name, oldCode, req), name);
      if (!gen.ok) {
        return message.reply(`── KIYOTAKA ──\nÉchec : ${gen.error}`);
      }
      const applied = applyCode(name, gen.code, { api, usersData });
      return message.reply(
        `── KIYOTAKA ──\nCommande « ${name} » modifiée. État : ${applied.state}.`
      );
    }

    const input = args.join(" ").trim();
    if (!input) {
      return message.reply("── KIYOTAKA ──\nEntrée manquante.");
    }

    const userName = await usersData.getName(uid).catch(() => "Utilisateur");
    const raw = await askAI(chatPrompt(uid, userName, input));
    const checked = await verifyAnswer(cleanForMessenger(raw));
    remember(uid, input, checked.text);

    const finalText = checked.note ? `${checked.text}\n\n${checked.note}` : checked.text;
    return sendLong({ message, event, commandName }, finalText, true);
  },

  onReply: async function ({ event, message, Reply, api, usersData }) {
    const uid = String(event.senderID);

    if (Reply.pending && Reply.pending.action === "repair") {
      const ans = (event.body || "").trim().toLowerCase();
      if (!YES.includes(ans)) {
        return message.reply("── KIYOTAKA ──\nCorrection annulée.");
      }
      const { name, code } = Reply.pending;
      const applied = applyCode(name, code, { api, usersData });
      liveStats.repairs++;
      return message.reply(
        `── KIYOTAKA ──\nCorrection appliquée sur « ${name} ». État : ${applied.state}.`
      );
    }

    if (Reply.mode === "chat" && String(Reply.author) === uid) {
      const input = (event.body || "").trim();
      if (!input) return;
      const userName = await usersData.getName(uid).catch(() => "Utilisateur");
      const raw = await askAI(chatPrompt(uid, userName, input));
      const checked = await verifyAnswer(cleanForMessenger(raw));
      remember(uid, input, checked.text);

      const finalText = checked.note ? `${checked.text}\n\n${checked.note}` : checked.text;
      return sendLong({ message, event, commandName: Reply.commandName }, finalText, true);
    }
  }
};
