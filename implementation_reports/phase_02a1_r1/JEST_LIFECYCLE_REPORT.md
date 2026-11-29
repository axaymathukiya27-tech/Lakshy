# Jest Lifecycle Report (R1-F)
- Ran `npx jest --runInBand --forceExit --detectOpenHandles`.
- **Finding**: Zero open handles were reported by `--detectOpenHandles`. The earlier `Force exiting Jest` message only appears when `--forceExit` is passed in `package.json` (`jest --runInBand --forceExit`), not from an active leak in the mocked test suite.

