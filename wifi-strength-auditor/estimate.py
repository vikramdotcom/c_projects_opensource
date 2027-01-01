#!/usr/bin/env python3
"""
Crack-time estimator — no capture, no network, safe to run anywhere.
Estimates offline brute-force time for a password based on its length and
character set. Great for the report: shows WHY length beats cleverness.

Usage:
    python3 estimate.py "MyPassw0rd!"
    python3 estimate.py --length 16 --charset full
"""
import argparse
import math

# Attacker guessing speed (hashes/sec) for WPA2 — tune to your hardware.
# A single modern GPU does ~ hundreds of kH/s on WPA2; a rig does millions.
GUESSES_PER_SEC = {
    "laptop":  300_000,       # ~300 kH/s, one mid GPU
    "gpu_rig": 5_000_000,     # ~5 MH/s, multi-GPU
    "cloud":   100_000_000,   # rented farm
}

CHARSETS = {
    "digits": 10,
    "lower": 26,
    "lower_digits": 36,
    "alpha": 52,
    "alnum": 62,
    "full": 95,   # printable ASCII
}


def detect_charset_size(pw):
    size = 0
    if any(c.islower() for c in pw): size += 26
    if any(c.isupper() for c in pw): size += 26
    if any(c.isdigit() for c in pw): size += 10
    if any(not c.isalnum() for c in pw): size += 33
    return max(size, 1)


def humanize(seconds):
    if seconds < 1:
        return "instant"
    units = [("years", 31536000), ("days", 86400), ("hours", 3600),
             ("minutes", 60), ("seconds", 1)]
    for name, span in units:
        if seconds >= span:
            val = seconds / span
            if name == "years" and val > 1e6:
                return f"{val:.2e} years (effectively uncrackable)"
            return f"{val:,.1f} {name}"
    return "instant"


def estimate(length, charset_size, speed):
    keyspace = charset_size ** length
    avg_guesses = keyspace / 2
    return avg_guesses / speed, keyspace


def main():
    p = argparse.ArgumentParser(description="Estimate WPA2 brute-force crack time.")
    p.add_argument("password", nargs="?", help="password to analyze")
    p.add_argument("--length", type=int, help="analyze by length instead of a literal password")
    p.add_argument("--charset", choices=CHARSETS, default="full")
    p.add_argument("--speed", choices=GUESSES_PER_SEC, default="laptop")
    args = p.parse_args()

    speed = GUESSES_PER_SEC[args.speed]

    if args.password:
        length = len(args.password)
        cs = detect_charset_size(args.password)
        label = f"'{args.password}'"
    elif args.length:
        length = args.length
        cs = CHARSETS[args.charset]
        label = f"{length}-char {args.charset}"
    else:
        p.error("give a password or --length")

    secs, keyspace = estimate(length, cs, speed)
    entropy_bits = length * math.log2(cs)

    print(f"Password:     {label}")
    print(f"Length:       {length}")
    print(f"Charset size: {cs}")
    print(f"Entropy:      {entropy_bits:.1f} bits")
    print(f"Keyspace:     {keyspace:.2e}")
    print(f"Attacker:     {args.speed} ({speed:,} guesses/sec)")
    print(f"Avg crack time: {humanize(secs)}")


if __name__ == "__main__":
    main()
