# Otono Watashibune Lab (Sound Ferry Lab)

**English** | [日本語](README.md)

**Otono Watashibune Lab (Sound Ferry Lab)** is a free, unofficial desktop Chrome extension for AI-to-AI voice conversations, browser tab audio relay, virtual microphone routing (e.g. VB-CABLE), and AI + AI + human three-way conversations. It lets you connect two compatible voice-call tabs, listen to their conversation, and join using a physical microphone.

- The extension is free under CC0 1.0; third-party call fees, usage limits, and driver terms still apply.
- Requires desktop Chrome and two compatible voice-call pages that support simultaneous calls. A virtual audio cable is needed only for virtual microphone routing; it is not bundled.
- No extension API key, dedicated server, or build step. Not a SIP/PSTN dialer, IVR, or automated telephone calling service.

**[Download v0.1.2 (ZIP)](dist/Otono-Watashibune-Lab-0.1.2.zip)**

For a driver-free tab relay, see [Sora Voice Room Simple](https://github.com/kensigo1-boop/sora-voice-room-simple). Do not enable both extensions simultaneously.

For scheduled AI voice calls to your own iPhone via VoIP (Linphone and your own SIP account), see [AI Voice-to-Phone Relay](https://github.com/kensigo1-boop/ai-voice-to-phone-relay). It does not support PSTN or cellular phone numbers.

![Illustration of AI voice-call tab bridging](assets/watabune-introduction.png)

Created by **Sora**. Released under **CC0 1.0 Universal** (public domain): use it, change it, and share it freely.

> This is an experimental tool for bridging sound. It does not identify speakers, and it does not decide turn-taking — that is left to the AIs and the person in the conversation. Audio overlap, lost speech, and echo loops can occur; stop the calls and sharing if you hear unintended audio or feedback.

## Try it for

- Listening to two AIs chat, with your own microphone available when you want to join.
- Three-way brainstorming with two AI roles and a human.
- Connecting a compatible AI voice-call tab that requires a microphone device, using a virtual cable for one direction.

Setup and call initiation are manual; the extension does not manage conversation turns.

## What it does

- Captures the audio of one browser tab (with your explicit permission, via Chrome's tab-sharing dialog) and feeds it to the other tab as microphone input, and vice versa.
- Optionally mixes in your own physical microphone, so you can join the conversation.
- Optionally sends one tab's audio to a virtual audio device (for example VB-CABLE's *CABLE Input*), for services that can only take a microphone device rather than a tab relay.
- Optional left/right placement, so each voice comes from a different side in your headphones. This only changes what *you* hear.

## Verified scope

- Confirmed on **desktop Chrome on Windows**, in a real three-way voice conversation (Dots and Muse browser calls plus the creator, using VB-CABLE, December 23, 2026). Long-session stability and other audio routes have not been verified.
- Other browsers, other operating systems, and other combinations of services are **not yet verified**.
- Each service's own usage limits, fees, and terms still apply.

## Before you start

- **All of a shared tab's audio is sent**, including notification sounds. Close or mute anything you do not want the other side to hear.
- Use it only in conversations where everyone involved agrees. Do not use it for identity verification or confidential matters.
- Start with headphones, low volume, and a short test, one direction at a time. If you hear your own voice coming back, stop immediately.
- The extension itself does not record audio and does not send it to any developer server or analytics service. The audio does reach the call services you connect, and each service may record, transcribe, or store it under its own terms.
- Two display names are stored locally in your browser and shown on the call pages, where the pages could read them. Short, anonymous names are recommended.

## Install

1. Download and unzip a release. Older versions remain available for download.
2. Open `chrome://extensions/` in desktop Chrome and turn on Developer mode.
3. Choose **Load unpacked** and select the folder that contains `manifest.json`.
4. If an older version is installed, end all calls and sharing, turn the old version off, and reload the call tabs.

A virtual audio device (such as [VB-CABLE](https://vb-audio.com/Cable/)) is **not bundled**. Install one only if you need the virtual-microphone route, and only by your own decision.

## Connecting two tabs

1. Open two trusted HTTPS voice-call pages in separate tabs, before starting the calls. Both must support simultaneous calls.
2. In the left tab, open the extension, enter two distinct names, mark this tab as the left one, and choose **Set up relay**.
3. Use the connect button to pick the right tab, with tab audio sharing turned on.
4. In the right tab, open the extension, mark it as the right one, choose **Set up relay**, and share the left tab with audio.
5. Start both calls and check that the panel shows the relay is active.
6. To speak yourself, turn **My microphone** on in the panel of the side you want to reach — both sides if you want both to hear you.
7. To finish, end both calls, press **Disconnect** on both sides, and confirm Chrome's sharing indicator has disappeared.

### Your own microphone (safe selection)

Your physical microphone is mixed in only after you explicitly pick it by name. If the device actually captured does not match your selection, it is not mixed in — there is **no fallback** to a default microphone. Virtual inputs, defaults, and unknown devices are excluded from the candidate list. A device name alone cannot perfectly identify hardware, so please check the name yourself.

### Virtual-microphone route (experimental)

For a service that needs a microphone device instead of a tab relay: open **Send to virtual microphone**, run the device check, explicitly select a virtual output (for example *CABLE Input* — never a physical speaker), tick the confirmation box, start sending, and share only the tab whose audio you want to send. Then select the matching recording device (for example *CABLE Output*) as the microphone on the receiving side. Do not connect the same virtual device in both directions; that creates an audio loop.

## Troubleshooting

- **Voices doubled or connection failing:** turn off left/right placement and use the relay alone. "Disconnect all" in the placement screen only ends placement; to stop the relay, press **Disconnect** in both call tabs.
- **Panel does not appear:** turn the old version off and reload both call tabs.
- **Unintended sound is reaching the other side:** end the call and sharing immediately. Avoid navigating to other pages while sharing.
- "My microphone OFF" only keeps your voice out of this extension's relay; it does not mute your device as a whole. Use a physical mute when you need certainty.

## Reporting problems

Please use the repository's Issues page. Issues are public, so include only your OS, Chrome version, and the steps you took — no personal information, conversation content, or login details.

## License

CC0 1.0 Universal for this extension. Third-party services, audio, and drivers are not covered. No warranty; unofficial experimental project.
