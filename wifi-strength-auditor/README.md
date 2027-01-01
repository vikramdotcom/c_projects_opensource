# WiFi Password Strength Auditor

A lab tool that measures how resistant **your own** WiFi password is to real-world
cracking. It captures a WPA2 handshake from a router you control, runs it through
[Hashcat](https://hashcat.net/hashcat/) with a wordlist + rules, and reports
whether (and how fast) the password falls.

The point isn't to break in anywhere — it's to *prove* why length and randomness
beat any wordlist, with numbers you generate yourself.

> ⚠️ **Authorized use only.** Run this only against a network you own or have
> **written permission** to test. Capturing handshakes or cracking passwords on
> networks you don't control is unauthorized access and is illegal in most
> countries (e.g. India IT Act §43/§66, US CFAA, UK Computer Misuse Act). This
> repo is built for a lab router you set up yourself. See [ETHICS.md](ETHICS.md).

---

## What it demonstrates

- How a WPA2 4-way handshake is captured (802.11 basics)
- How offline dictionary + brute-force attacks work
- **Why password entropy wins:** an 8-char dictionary word cracks in seconds;
  a 16-char random passphrase is effectively uncrackable on a laptop
- Measured time-to-crack vs. password length/complexity (your report's centerpiece)

## Requirements

| Platform | Notes |
|----------|-------|
| **Kali / Ubuntu / Linux** | Recommended. Needs a WiFi adapter that supports **monitor mode**. |
| **Android (Termux/NetHunter)** | Works with a supported external adapter. |
| **Windows** | Hashcat cracking works; **capture** generally needs Linux/monitor-mode, so capture on Linux/Termux and copy the `.hc22000` file over. |

Install:

```bash
# Debian/Kali/Ubuntu
sudo apt update
sudo apt install -y aircrack-ng hcxtools hashcat

# Wordlist (rockyou) is a classic teaching list
# Kali: /usr/share/wordlists/rockyou.txt.gz  -> gunzip it first
```

## Lab setup (do this once)

1. Take a spare router (or your phone's hotspot) **that you own**.
2. Set it to **WPA2-PSK**.
3. You'll test several passwords on it — start with a weak one, then a strong one,
   to see the difference.

## Usage

### 1. Capture a handshake (Linux)

```bash
# find your adapter, enable monitor mode
sudo airmon-ng start wlan0

# capture — replace with YOUR router's channel + BSSID
sudo airodump-ng -c 6 --bssid AA:BB:CC:DD:EE:FF -w mycap wlan0mon
# reconnect a device to your own router to force the handshake, then Ctrl-C
```

Convert to Hashcat format:

```bash
hcxpcapngtool -o mynet.hc22000 mycap-01.cap
```

### 2. Audit the strength

```bash
python3 audit.py mynet.hc22000 --wordlist /path/to/rockyou.txt
```

The script runs Hashcat and prints a verdict:

```
[+] Handshake loaded: mynet.hc22000
[*] Running dictionary attack (rockyou.txt, 14M candidates)...
[!] CRACKED in 4s  ->  password: 'summer2024'
    VERDICT: VERY WEAK. A dictionary word is found almost instantly.
```

vs.

```
[*] Running dictionary attack...
[*] Running brute-force (8 chars, a-z0-9)...
[+] NOT cracked after 14M words + 2h brute-force sample.
    VERDICT: STRONG against offline wordlist + short brute-force.
    Estimated full keyspace crack time: ~3.4 years @ 300 kH/s.
```

## Project report angle (for the writeup)

Run the auditor against a table of passwords and chart the results:

| Password | Type | Time to crack |
|----------|------|---------------|
| `12345678` | numeric | instant |
| `password` | dict word | instant |
| `Summer2024` | word+year | seconds |
| `Tr0ub4dor&3` | leet phrase | hours–days |
| `correct-horse-battery-staple` | 4 random words | centuries |

Conclusion writes itself: **entropy, not cleverness, is what protects a network.**

## Files

- `audit.py` — runs Hashcat against a `.hc22000` and gives a strength verdict
- `estimate.py` — standalone: estimate crack time from password length/charset (no capture needed, safe anywhere)
- `ETHICS.md` — authorization scope and legal notes

## License

MIT — for educational use. You are responsible for using it only where authorized.
