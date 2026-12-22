# Android signing key

`duo-fit.keystore.enc` is the app's permanent Android signing key, encrypted
(AES-256, PBKDF2 with 300,000 rounds). The Android workflow decrypts it with the
`KEYSTORE_PASSWORD` repository secret. Every build signed with it installs as an
update over the previous one.

Without the password the file is useless, so it is safe in a public repo. Keep
the password somewhere safe outside GitHub too: GitHub secrets cannot be read
back, and a new key would mean uninstalling the app once more.
