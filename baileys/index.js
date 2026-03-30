import makeWASocket, {
    useMultiFileAuthState,
    fetchLatestBaileysVersion,
    downloadMediaMessage
} from "@whiskeysockets/baileys"
import P from "pino"
import axios from "axios"
import fs from "fs"
import path from "path"

async function start() {
    const { state, saveCreds } = await useMultiFileAuthState("./auth")
    const { version } = await fetchLatestBaileysVersion()

    const sock = makeWASocket({
        version,
        auth: state,
        printQRInTerminal: true,
        logger: P({ level: "silent" })
    })

    sock.ev.on("creds.update", saveCreds)

    // 🔥 Forward ALL messages to webhook
    sock.ev.on("messages.upsert", async ({ messages }) => {
        const msg = messages[0]
        if (!msg.message) return

        const sender = msg.key.remoteJid
        const isGroup = sender.endsWith("@g.us")

        let text = msg.message.conversation ||
            msg.message.extendedTextMessage?.text ||
            null

        let mediaPath = null

        // 📥 If message contains media, download it
        if (msg.message.imageMessage || msg.message.videoMessage || msg.message.documentMessage) {
            const buffer = await downloadMediaMessage(msg, "buffer", {}, { logger: P({ level: "silent" }) })
            const ext = msg.message.imageMessage ? "jpg" :
                msg.message.videoMessage ? "mp4" :
                    "bin"

            const filename = `media_${Date.now()}.${ext}`
            mediaPath = path.join("media", filename)

            if (!fs.existsSync("media")) fs.mkdirSync("media")
            fs.writeFileSync(mediaPath, buffer)
        }

        // 📤 Send to webhook
        const response = await axios.post(process.env.WEBHOOK_URL, {
            sender,
            isGroup,
            text,
            mediaPath
        }).catch(() => null)

        // 🔁 If webhook returns a reply, send it back to WhatsApp
        if (response?.data?.reply) {
            await sock.sendMessage(sender, { text: response.data.reply })
        }
    })

    console.log("Baileys listener running...")
}

start()
