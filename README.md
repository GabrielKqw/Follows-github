# GitHub BR Auto Follow Script

A JavaScript automation script that searches for GitHub users with Brazilian locations, validates their profile data, and follows them automatically using the GitHub REST API.

This script was designed for controlled user discovery with detailed runtime logs, batch pauses, and configurable delays.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [How It Works](#how-it-works)
- [Configuration](#configuration)
- [Why Delays Matter](#why-delays-matter)
- [Logs and Runtime Output](#logs-and-runtime-output)
- [Usage](#usage)
- [Script](#script)
- [Important Notes](#important-notes)
- [Recommended Settings](#recommended-settings)

---

## Overview

This script performs the following flow:

1. Searches GitHub users using multiple location-based queries
2. Collects unique usernames from search results
3. Fetches each user profile
4. Validates whether the profile appears to be from Brazil
5. Follows valid users
6. Applies delays and batch pauses to reduce request bursts
7. Logs every important action during execution

It is useful for testing GitHub API integrations, automating profile discovery, and building scripts that require visibility into request flow and rate behavior.

---

## Features

- Multiple search queries for Brazilian regions
- Profile validation before follow action
- Detailed structured logs
- Configurable follow limits
- Configurable request delays
- Batch safety pauses
- Easy to customize and extend

---

## How It Works

### 1. Search Queries
The script runs multiple GitHub user search queries such as:

- `location:Brazil followers:>5 repos:>1`
- `location:Brasil followers:>5 repos:>1`
- `"Sao Paulo" followers:>5 repos:>1`

These help find users more likely to be relevant based on profile location and minimum activity.

### 2. Candidate Collection
All returned usernames are stored in a `Set`, which removes duplicates automatically.

### 3. Profile Inspection
For each username, the script requests full profile data from:

```bash
https://api.github.com/users/{username}
