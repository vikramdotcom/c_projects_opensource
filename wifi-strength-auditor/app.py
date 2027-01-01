#!/usr/bin/env python3
"""
Streamlit UI for the WiFi password crack-time estimator.
Runs entirely on your machine — nothing is sent anywhere.

Run:
    streamlit run app.py
"""
import math
import streamlit as st

# Reuse the audited estimator logic (no network, no capture).
from estimate import (
    CHARSETS,
    GUESSES_PER_SEC,
    detect_charset_size,
    estimate,
    humanize,
)

st.set_page_config(page_title="WiFi Password Strength", page_icon="📶", layout="centered")

st.title("📶 WiFi Password Strength Auditor")
st.caption(
    "Estimates offline WPA2 brute-force crack time from a password's length and "
    "character set. Runs locally — your password never leaves this machine."
)

speed_label = st.sidebar.select_slider(
    "Attacker hardware",
    options=list(GUESSES_PER_SEC.keys()),
    value="laptop",
)
speed = GUESSES_PER_SEC[speed_label]
st.sidebar.caption(f"{speed:,} guesses/sec")

mode = st.radio(
    "Analyze by",
    ["Type a password", "Length + charset only"],
    horizontal=True,
)

if mode == "Type a password":
    pw = st.text_input("Password", type="password", placeholder="typed locally, never stored")
    if not pw:
        st.info("Enter a password above to see its strength.")
        st.stop()
    length = len(pw)
    cs = detect_charset_size(pw)
    label = "your password"
else:
    length = st.slider("Length", min_value=1, max_value=40, value=12)
    charset = st.selectbox("Character set", list(CHARSETS.keys()), index=list(CHARSETS).index("full"))
    cs = CHARSETS[charset]
    label = f"{length}-char {charset}"

secs, keyspace = estimate(length, cs, speed)
entropy_bits = length * math.log2(cs)

# Verdict banner
if secs < 3600:
    st.error(f"🔴 VERY WEAK — cracked in **{humanize(secs)}**")
elif secs < 31536000:  # < 1 year
    st.warning(f"🟠 WEAK — cracked in **{humanize(secs)}**")
elif secs < 31536000 * 1e6:
    st.info(f"🟡 MODERATE — ~**{humanize(secs)}**")
else:
    st.success(f"🟢 STRONG — **{humanize(secs)}**")

c1, c2, c3 = st.columns(3)
c1.metric("Length", length)
c2.metric("Charset size", cs)
c3.metric("Entropy", f"{entropy_bits:.1f} bits")

st.write(f"**Keyspace:** {keyspace:.2e}  ·  **Avg crack time:** {humanize(secs)}")
st.progress(min(entropy_bits / 128, 1.0), text=f"{entropy_bits:.0f} / 128 bits")

st.caption(
    "Fix weak results with 16+ random characters or a 4+ random-word passphrase. "
    "For a real handshake test, use audit.py with hashcat — authorized networks only."
)
