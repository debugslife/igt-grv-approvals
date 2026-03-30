import makeWASocket, { useMultiFileAuthState } from "@whiskeysockets/baileys"
import P from "pino"

async function start() {
    const { state, saveCreds } = await useMultiFileAuthState("./auth")
    const sock = makeWASocket({
        auth: state,
        printQRInTerminal: true,
        logger: P({ level: "silent" })
    })

    sock.ev.on("creds.update", saveCreds)

    sock.ev.on("messages.upsert", async ({ messages }) => {
        const msg = messages[0]
        console.log("New message:", msg)
    })
}

start()