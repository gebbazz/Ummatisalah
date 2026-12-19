# Restore point index

| ID | Source reference | Scope / evidence |
| --- | --- | --- |
| RP-204 | 5b374f8ae1c3219f6c42611f24ed72e5cdd08d6e | Staging template; CI 49940157198 |
| RP-205–207 | RP-204 source, separate owner evidence | Staging dashboard evidence only; no source changes |
| RP-208 | 1730ea6bc8a7777412827ee5c96391a0842a6e92 | Staging owner plan; CI 50063568623, five of six |
| RP-209 | 56648a01e8e99f443ef7df8f98de752e554818b5 | Test and private staging design; CI 50065031175 successful. Existing owner-held RP-209 ZIP and TXT copies; preserve them. |
| RP-211 | 4cfa5bb654bec9bce9b1b3ff532043708e37e3f7 | Continuity-only; CI 50367335516 successful, owner-held full ZIP restored with matching Git tree. |
| RP-210 | Commit updating CURRENT_STATUS.json for RP-210 on draft PR #67 | Source-only notification recovery; exact commit and archive SHA256 in external restore manifest after publication. Matching CI 50373265507 passed; full source restore verified. |
| RP-213 | Commit updating CURRENT_STATUS.json for RP-213 on draft PR #67 | Notification health display, source-only; exact commit and checksum in external manifest. |
| RP-212 | RP-211 exact head (read-only, no new commit) | Repository-only transfer passed; owner confirmed; alternate account/provider pending. |
| RP-214 | Published baseline f34b0a90e7973ea861f1d710ce5f763e3c2ba2d7; unpublished local candidate | Dual full-source archives and external manifest; Run 386 failed, local tests passed; not a published milestone. |
| RP-215 | Commit updating CURRENT_STATUS.json for RP-215 | Exact published commit, tree and CI evidence in verified external full-source manifest; no runtime changes relative to RP-214 published baseline. |
| RP-216 | RP-215 baseline 0c1e594ba3a5ad909d2ffe01ea2ff0b6307b5404; unpublished candidate | Both full source archives and local tests in external restore manifest, RP-215 CI green; actual staging not verified. |
| RP-217 | Commit updating CURRENT_STATUS.json for RP-217 | Exact published source tree and matching CI to be verified from external restore manifest; live staging unverified. |
| RP-218 | RP-217 baseline b739abcda3d7e899d4af7abbc91cfc172b14040d; unpublished local candidate | Both full source trees and local test evidence in external manifest. |
| RP-219 | Commit updating CURRENT_STATUS.json for RP-219 | Exact published source and matching CI in external manifest; no live activation. |

Historical records are preserved in repository numbered documentation and the owner's earlier snapshots. Future entries must record actual commit SHA, explicit scope, validation evidence, artifact name and checksum in external manifest (never embed a commit's own hash in itself). Do not label a delta as a full snapshot.
