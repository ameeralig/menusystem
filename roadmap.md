# Selected security fixes

- [x] Protect selected profile, statistics, service-only and storage write policies.
- [x] Preserve public store names and avatars through limited reads.
- [x] Verify selected fixes and update scan statuses: seven read-only regression checks and anonymous browser checks passed; scan resolved seventeen selected findings.
- [x] Removed multiplayer games and score submissions instead, as requested by the owner.
- [ ] Await owner decision on two public category-image read findings and one public aggregate-statistics finding; changing these would affect intentional public access.

# Permanent feature removal

- [x] Remove games, assistants, generation tools, stories and credits from the interface and active code.
- [x] Delete dedicated data, settings, deployed functions and the user-managed model key.
- [x] Verify remaining menu flows, manual bot commands and removal regression checks: both store pages and removed games route checked; four manual-command tests and five database regression checks passed.
- [x] Deploy updated manual bot, store integration and account deletion services.
- [ ] Publish the updated interface to match the already-applied data removal; waits for the owner.

# Default store template only

- [x] Remove extra store templates, selection controls and template reads from active code.
- [x] Removed obsolete stored template setting and deployed updated manual bot.
- [x] Verified default menus and sharing on checkpoint and gclup, removed-setting SQL check and four manual-bot tests.
