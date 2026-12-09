# Status

Initial specification and unverified POC source. No participant release, native SDK/CLI/bridge bundle, dependency lockfile or verified physical POC yet. All 18 applications remain to be implemented and tested. Source baselines inspected: robotos 06cbaf6; firmware workshop a4a1c79. Firmware workshop reports 32/32 hardware boot targets and live trained 4c models in standalone examples, not end-to-end reference image to Next proof.

| Phase | Status |
|---|---|
| Curriculum, stack, architecture, catalog | Defined |
| POC candidate source | Initial read-only slice, not executed |
| Approved shared host distribution and pinned dependencies | Pending |
| POC physical hardware, commands, AI integration | Not run |
| 18 projects and solutions | Pending |
| Clean-room builds, browser and hardware tests | Not run |
| Classroom dry run / release | Not run |

Known blockers: bridge's canonical AI event path must be verified; prebuilt reference firmware's actual model identity and availability on fresh boards must be checked. Host native SDK/bridge version compatibility not verified. POC requires locally built/approved SDK entry and canonical interfaces. Do not treat project source or upstream test reports as acceptance for this repository.
