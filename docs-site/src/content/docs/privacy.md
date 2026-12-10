---
title: Privacy Policy
template: splash
description: How Petal handles information in the macOS app and on its documentation site.
editUrl: false
---

Lotus&Company Inc. develops Petal, a macOS developer utility. Petal does not send your tool inputs, usage analytics, or crash reports to Lotus&Company.

## Data on your Mac

Petal stores preferences, database connection history, and phrase templates on your Mac. It does not save database passwords. To remove Petal's stored settings and history, follow the [uninstall instructions](/petal/guides/getting-started/installation/#uninstall).

If you previously used the Qt version of DevTools, quit both DevTools and Petal. In Finder, choose **Go > Go to Folder**, open `~/Library/Preferences/`, and move `com.trolltech.unknown-organization.DevTools.plist` to the Trash if it exists. A local build of Petal can otherwise import legacy settings and connection history again.

## Network connections

When you use the HTTP or database tools, Petal sends the request data or credentials you provide to the server you choose. This includes services on your local network. Petal follows HTTP redirects only when the URL scheme, host, and port stay the same. For other redirects, Petal returns the redirect response without sending request data or credentials to the destination. Each server operator handles the information it receives under its own policies.

## App Store and TestFlight diagnostics

Apple may share diagnostic information depending on your [macOS analytics settings](https://support.apple.com/guide/mac-help/mh27990/mac). For beta builds, Apple collects and shares diagnostics, usage information, and any feedback you submit through TestFlight. Lotus&Company uses these reports to investigate issues and improve Petal. See [TestFlight & Privacy](https://www.apple.com/legal/privacy/data/en/test-flight/).

## Website and contact

GitHub Pages hosts this site. GitHub logs visitors' IP addresses for security purposes and describes its practices in the [GitHub General Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

For questions about privacy or information you provide when contacting us, use the contact details in the [Lotus&Company Privacy Policy](https://lotusandcompanyinc.com/privacy-policy/).
