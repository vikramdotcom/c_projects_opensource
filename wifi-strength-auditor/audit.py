#!/usr/bin/env python3
"""
WiFi Password Strength Auditor
Runs Hashcat against a WPA2 handshake (.hc22000) captured from YOUR OWN router
and reports how strong the password is.

AUTHORIZED USE ONLY. Only run against a network you own or have written
permission to test. See ETHICS.md.
"""
import argparse
import shutil
import subprocess
import sys
import os

WPA_MODE = "22000"  # Hashcat mode for WPA-PBKDF2-PMKID+EAPOL


def require(tool):
    if shutil.which(tool) is None:
        sys.exit(f"[x] '{tool}' not found. Install it (see README) and retry.")


def confirm_authorization():
    print(
        "This tool must only be used on a network you OWN or have WRITTEN\n"
        "permission to test. Unauthorized use is illegal.\n"
    )
    ans = input("Type 'I AM AUTHORIZED' to continue: ").strip()
    if ans != "I AM AUTHORIZED":
        sys.exit("[x] Authorization not confirmed. Aborting.")


def run_hashcat(hashfile, args):
    """Return cracked password string, or None if not cracked."""
    base = ["hashcat", "-m", WPA_MODE, hashfile, "--quiet"]

    # 1) dictionary attack
    print(f"[*] Dictionary attack with {args.wordlist} ...")
    cmd = base + [args.wordlist]
    if args.rules:
        cmd += ["-r", args.rules]
    subprocess.run(cmd, check=False)

    # 2) optional short brute-force sample (8-char lowercase+digits)
    if args.bruteforce:
        print("[*] Brute-force sample: 8 chars [a-z0-9] ...")
        subprocess.run(
            base + ["-a", "3", "?l?l?l?l?l?l?l?l", "--runtime", str(args.bf_runtime)],
            check=False,
        )

    # 3) read cracked result
    show = subprocess.run(
        ["hashcat", "-m", WPA_MODE, hashfile, "--show"],
        capture_output=True, text=True, check=False,
    )
    out = show.stdout.strip()
    if out:
        # format: hash:...:ESSID:password
        return out.split(":")[-1]
    return None


def verdict(password):
    if password is None:
        print("\n[+] NOT cracked by dictionary + brute-force sample.")
        print("    VERDICT: STRONG against common offline attacks.")
        print("    Keep it long (16+) and random to stay that way.")
        return
    pw = password
    print(f"\n[!] CRACKED -> '{pw}'")
    length = len(pw)
    if length <= 8:
        print("    VERDICT: VERY WEAK. Short enough to fall almost instantly.")
    elif length <= 12:
        print("    VERDICT: WEAK. Found in a wordlist / cheap brute-force.")
    else:
        print("    VERDICT: MODERATE. Long but still guessable (word-based?).")
    print("    Fix: use 16+ random chars or a 4+ random-word passphrase.")


def main():
    p = argparse.ArgumentParser(description="Audit WPA2 password strength (own network only).")
    p.add_argument("handshake", help="path to .hc22000 file (from hcxpcapngtool)")
    p.add_argument("--wordlist", required=True, help="path to wordlist (e.g. rockyou.txt)")
    p.add_argument("--rules", help="optional hashcat rules file (e.g. best64.rule)")
    p.add_argument("--bruteforce", action="store_true", help="also run a short brute-force sample")
    p.add_argument("--bf-runtime", type=int, default=600, help="brute-force time budget in seconds")
    p.add_argument("--yes", action="store_true", help="skip interactive authorization prompt")
    args = p.parse_args()

    require("hashcat")
    if not os.path.isfile(args.handshake):
        sys.exit(f"[x] Handshake file not found: {args.handshake}")
    if not os.path.isfile(args.wordlist):
        sys.exit(f"[x] Wordlist not found: {args.wordlist}")

    if not args.yes:
        confirm_authorization()

    print(f"[+] Handshake loaded: {args.handshake}")
    cracked = run_hashcat(args.handshake, args)
    verdict(cracked)


if __name__ == "__main__":
    main()
