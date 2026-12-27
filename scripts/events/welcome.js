const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");

const FB_TOKEN = "6628568379%7Cc1e620fa708a1d5696fb991c1bde5662";
const MAX_CARDS = 5;

async function getImage(url) {
	const res = await axios.get(url, { responseType: "arraybuffer", timeout: 15000 });
	return Buffer.from(res.data);
}

async function loadAvatar(usersData, userID) {
	const urls = [];
	try {
		if (usersData && typeof usersData.getAvatarUrl === "function") {
			const u = await usersData.getAvatarUrl(userID);
			if (u) urls.push(u);
		}
	} catch (e) { /* source suivante */ }
	urls.push(`https://graph.facebook.com/${userID}/picture?width=500&height=500&access_token=${FB_TOKEN}`);

	for (const url of urls) {
		try {
			return await loadImage(await getImage(url));
		} catch (e) {
			console.error("[welcome] Avatar indisponible pour", userID, "-", e.message);
		}
	}
	return null;
}

function roundRect(ctx, x, y, w, h, r) {
	ctx.beginPath();
	ctx.moveTo(x + r, y);
	ctx.arcTo(x + w, y, x + w, y + h, r);
	ctx.arcTo(x + w, y + h, x, y + h, r);
	ctx.arcTo(x, y + h, x, y, r);
	ctx.arcTo(x, y, x + w, y, r);
	ctx.closePath();
}

function drawRoundAvatar(ctx, img, name, x, y, r, ring, ringWidth) {
	ctx.save();
	ctx.beginPath();
	ctx.arc(x, y, r, 0, Math.PI * 2);
	ctx.closePath();
	ctx.clip();
	if (img) {
		ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
	} else {
		ctx.fillStyle = "#16181d";
		ctx.fillRect(x - r, y - r, r * 2, r * 2);
		ctx.fillStyle = "#e5e7eb";
		ctx.font = `bold ${Math.round(r * 0.9)}px sans-serif`;
		ctx.textAlign = "center";
		ctx.fillText((name || "?").charAt(0).toUpperCase(), x, y + r * 0.3);
		ctx.textAlign = "left";
	}
	ctx.restore();
	ctx.strokeStyle = ring;
	ctx.lineWidth = ringWidth;
	ctx.beginPath();
	ctx.arc(x, y, r, 0, Math.PI * 2);
	ctx.stroke();
}

function drawPill(ctx, text, cx, y, bg, fg) {
	ctx.font = "bold 17px sans-serif";
	const w = Math.min(300, ctx.measureText(text).width + 38);
	ctx.fillStyle = bg;
	roundRect(ctx, cx - w / 2, y, w, 32, 6);
	ctx.fill();
	ctx.fillStyle = fg;
	ctx.textAlign = "center";
	ctx.fillText(text, cx, y + 22, w - 20);
	ctx.textAlign = "left";
}

async function buildCard(opts) {
	const W = 1000, H = 660;
	const accent = opts.accent || "#dc2626";
	const canvas = createCanvas(W, H);
	const ctx = canvas.getContext("2d");

	// Fond sombre Kiyotaka (noir / anthracite + lueur rouge contrôlée)
	const grad = ctx.createLinearGradient(0, 0, W, H);
	grad.addColorStop(0, "#090a0d");
	grad.addColorStop(0.55, "#111318");
	grad.addColorStop(1, "#07080a");
	ctx.fillStyle = grad;
	ctx.fillRect(0, 0, W, H);

	ctx.strokeStyle = "rgba(255,255,255,0.03)";
	ctx.lineWidth = 1;
	for (let x = 0; x < W; x += 40) {
		ctx.beginPath();
		ctx.moveTo(x, 0);
		ctx.lineTo(x, H);
		ctx.stroke();
	}
	for (let y = 0; y < H; y += 40) {
		ctx.beginPath();
		ctx.moveTo(0, y);
		ctx.lineTo(W, y);
		ctx.stroke();
	}

	const glow = ctx.createRadialGradient(230, 300, 10, 230, 300, 340);
	glow.addColorStop(0, "rgba(220,38,38,0.22)");
	glow.addColorStop(1, "rgba(220,38,38,0)");
	ctx.fillStyle = glow;
	ctx.fillRect(0, 0, W, H);

	// Bandeau supérieur
	ctx.fillStyle = "#12141a";
	ctx.fillRect(0, 0, W, 124);
	ctx.fillStyle = accent;
	ctx.fillRect(0, 124, W, 4);

	ctx.textAlign = "left";
	ctx.textBaseline = "alphabetic";
	ctx.fillStyle = "#f9fafb";
	ctx.font = "bold 44px sans-serif";
	ctx.fillText(opts.title, 48, 66, 760);
	ctx.fillStyle = "#9ca3af";
	ctx.font = "22px sans-serif";
	ctx.fillText(opts.subtitle, 50, 102, 760);

	// Membre principal
	const ax = 230, ay = 300, ar = 102;
	ctx.strokeStyle = "rgba(220,38,38,0.35)";
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.arc(ax, ay, ar + 18, 0, Math.PI * 2);
	ctx.stroke();

	drawRoundAvatar(ctx, opts.main.avatar, opts.main.name, ax, ay, ar, accent, 5);
	ctx.textAlign = "center";
	ctx.fillStyle = "#f9fafb";
	ctx.font = "bold 32px sans-serif";
	ctx.fillText(opts.main.name, ax, ay + ar + 54, 380);
	drawPill(ctx, opts.mainLabel, ax, ay + ar + 70, accent, "#ffffff");
	ctx.textAlign = "left";

	// Auteur de l'action
	const bx = 770, by = 300, br = 78;
	if (!opts.actor.self) {
		const x1 = bx - br - 28, x2 = ax + ar + 42;
		ctx.strokeStyle = "rgba(229,231,235,0.45)";
		ctx.lineWidth = 3;
		ctx.setLineDash([10, 8]);
		ctx.beginPath();
		ctx.moveTo(x1, by);
		ctx.lineTo(x2, by);
		ctx.stroke();
		ctx.setLineDash([]);
	}

	if (opts.actor.self) {
		ctx.fillStyle = "#151820";
		ctx.beginPath();
		ctx.arc(bx, by, br, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = "#6b7280";
		ctx.lineWidth = 4;
		ctx.beginPath();
		ctx.arc(bx, by, br, 0, Math.PI * 2);
		ctx.stroke();
		ctx.fillStyle = "#d1d5db";
		ctx.font = "bold 24px sans-serif";
		ctx.textAlign = "center";
		ctx.fillText("SOLO", bx, by + 8);
		ctx.textAlign = "left";
	} else {
		drawRoundAvatar(ctx, opts.actor.avatar, opts.actor.name, bx, by, br, "#9ca3af", 4);
	}

	ctx.textAlign = "center";
	ctx.fillStyle = "#f9fafb";
	ctx.font = "bold 28px sans-serif";
	ctx.fillText(opts.actor.name, bx, by + br + 48, 340);
	drawPill(ctx, opts.actor.label, bx, by + br + 64, "#27272a", "#f4f4f5");
	ctx.textAlign = "left";

	// Bandeau groupe
	const sy = 540;
	ctx.fillStyle = "rgba(18, 20, 26, 0.9)";
	roundRect(ctx, 40, sy, W - 80, 60, 10);
	ctx.fill();
	ctx.strokeStyle = "rgba(255,255,255,0.12)";
	ctx.lineWidth = 1.5;
	roundRect(ctx, 40, sy, W - 80, 60, 10);
	ctx.stroke();

	drawRoundAvatar(ctx, opts.groupImg, opts.groupName, 80, sy + 30, 20, accent, 2);
	ctx.fillStyle = "#e5e7eb";
	ctx.font = "bold 22px sans-serif";
	ctx.fillText(`Groupe : ${opts.groupName}`, 116, sy + 38, 560);

	const now = new Date();
	ctx.textAlign = "right";
	ctx.fillStyle = "#9ca3af";
	ctx.font = "18px sans-serif";
	ctx.fillText(
		now.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" }) + " • " +
		now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
		W - 64, sy + 37, 300
	);
	ctx.textAlign = "left";

	// Pied
	ctx.fillStyle = accent;
	ctx.fillRect(0, H - 42, W, 2);
	ctx.fillStyle = "#9ca3af";
	ctx.font = "17px sans-serif";
	ctx.textAlign = "center";
	ctx.fillText("Kiyotaka Edition  •  Entrée enregistrée", W / 2, H - 14);
	ctx.textAlign = "left";

	const cacheDir = path.join(__dirname, "cache");
	await fs.ensureDir(cacheDir);
	const file = path.join(cacheDir, `${opts.cardName}_${Date.now()}_${Math.floor(Math.random() * 1e4)}.png`);
	await fs.writeFile(file, canvas.toBuffer("image/png"));
	return file;
}

function sendAsync(api, msg, threadID) {
	return new Promise(resolve => {
		api.sendMessage(msg, threadID, err => {
			if (err) console.error("[welcome] Erreur d'envoi :", err);
			resolve();
		});
	});
}

module.exports = {
	config: {
		name: "welcome",
		version: "2.0.0",
		author: "CRIMSON × Kiyotaka Edition",
		countDown: 5,
		role: 0,
		description: "Entrée de membre avec carte Kiyotaka (avatar + auteur).",
		category: "events"
	},

	onStart: async ({ api, event, threadsData, usersData }) => {
		if (event.logMessageType !== "log:subscribe") return;

		return async function () {
			const logData = event.logMessageData || {};
			const addedParticipants = logData.addedParticipants || [];
			if (!Array.isArray(addedParticipants) || addedParticipants.length === 0) return;

			const threadID = event.threadID;
			if (!threadID) return;

			const threadData = (await threadsData.get(threadID)) || {};
			if (threadData.settings && threadData.settings.sendWelcomeMessage === false) return;

			const threadName = threadData.threadName || "ce groupe";
			const botID = String(api.getCurrentUserID());
			const author = event.author ? String(event.author) : "";

			let groupImg = null;
			if (threadData.imageSrc) {
				try {
					groupImg = await loadImage(await getImage(threadData.imageSrc));
				} catch (e) { /* sans photo */ }
			}

			let inviterName = "";
			let inviterAvatar = null;
			if (author) {
				try {
					inviterName = (await usersData.getName(author)) || "";
				} catch (e) { /* nom vide */ }
				inviterAvatar = await loadAvatar(usersData, author);
			}

			const cacheFiles = [];
			let sent = 0;

			for (const participant of addedParticipants) {
				const userID = String(participant.userFbId || participant.userID || participant.id || "");
				if (!userID) continue;

				const fullName = participant.fullName || participant.name || "Nouveau membre";
				const isBot = userID === botID;
				const joinedAlone = !author || author === userID;

				if (sent >= MAX_CARDS) continue;
				sent++;

				const body = isBot
					? `── KIYOTAKA ──\nSystème intégré dans ${threadName}.\nAuteur : ${inviterName || "inconnu"}.`
					: `── KIYOTAKA ──\n${fullName} a rejoint ${threadName}.\n${joinedAlone ? "Entrée directe." : `Ajouté par ${inviterName || "inconnu"}.`}`;

				try {
					const avatar = await loadAvatar(usersData, userID);
					const file = await buildCard({
						cardName: "welcome",
						title: isBot ? "SYSTÈME ACTIF" : "NOUVEL ÉLÉMENT",
						subtitle: isBot ? "Initialisation du bot" : "Entrée dans le groupe",
						accent: "#dc2626",
						mainLabel: isBot ? "BOT" : "MEMBRE",
						main: { name: fullName, avatar, gray: false },
						actor: {
							name: joinedAlone ? "Entrée libre" : (inviterName || "Inconnu"),
							avatar: inviterAvatar,
							label: joinedAlone ? "AUTONOME" : "AJOUTÉ PAR",
							self: joinedAlone
						},
						groupName: threadName,
						groupImg
					});
					cacheFiles.push(file);
					await sendAsync(api, { body, attachment: fs.createReadStream(file) }, threadID);
				} catch (error) {
					console.error("[welcome] Erreur génération carte :", error);
					await sendAsync(api, body, threadID);
				}
			}

			setTimeout(() => cacheFiles.forEach(f => fs.remove(f).catch(() => {})), 20000);

			const extra = addedParticipants.length - sent;
			if (extra > 0) {
				await sendAsync(api, `── KIYOTAKA ──\n+${extra} autre(s) entrée(s) dans ${threadName}.`, threadID);
			}
		};
	}
};
