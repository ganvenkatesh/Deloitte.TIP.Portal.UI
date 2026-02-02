## [UISpaContainer ](https://dtstac.visualstudio.com/PlatformCommon/Support%20Team/_versionControl?path=%24%2FPlatformCommon%2FDev%2FUISpaContainer%2Fsrc%2FDeloitte.Portal.Frontend%2FREADME.md&_a=preview)
[UISpaContainer project](https://dtstac.visualstudio.com/PlatformCommon/Support%20Team/_versionControl?path=%24%2FPlatformCommon%2FDev%2FUISpaContainer%2Fsrc%2FDeloitte.Portal.Frontend%2FREADME.md&_a=preview) is a repository to create **Tip.Portal.UI** package. This package is used by all modules at [the STAC platform](https://kb.stac.deloitte.com/display/STACTIP/Platform).

#### Platform Common
Platform common documentation that is relevant to UISpaContainer project as well:
- [Platform Requirements](https://dtstac.visualstudio.com/PlatformCommon/Support%20Team/_versionControl?path=%24%2FPlatformCommon%2FDev%2FREADME.md&_a=preview)
- [Testing local version in Internet Explorer](https://dtstac.visualstudio.com/PlatformCommon/Support%20Team/_versionControl?path=%24%2FPlatformCommon%2FDev%2FREADME.md&_a=preview)

### Development

### How to start UI project:
1. `$ npm install -g bower grunt`
2. `$ npm install`
3. `$ bower install`
4. `$ grunt serve` // (http://localhost:9000 will start in browser)

### Deploy: create NuGet package
- [Beta package build](
https://dtstac.visualstudio.com/PlatformCommon/Support%20Team/_build/index?context=allDefinitions&path=%5CUISpaContainer%5CNugets&definitionId=208&_a=completed) used on DEV and QA environments only
- [Stable package build][Stable build] used on INT and upper environments
-  Local. create the contents of the NuGet package in ./dist:
  1. `$ npm install`
  2. `$ bower install`
  3. `$ grunt package`
  4. `$ grunt publish`

### Veracode scan
  `grunt package-veracode` - used to build tipportal`dist/js/app.js` and `dist/js/tipportal.vendor.js`, both used for Veracode scan  

### Releasing UISpaContainer stable package and deploy Portal
Recommendation on workflow  
**1. Stable UISpaContainer package (Deloitte.TIP.Portal.UI)**
1. Merge DEV to necessary branch with selected changes (PBIs).
1. Compare lists of PBIs at code (commits) and VSTS for release notes
    - all of PBIs and FIXes should match.
1. Check in UISpaContainer and run stable build
    - Builds-> UISpaContainer -> Nugets -> [NG_Bower_Portal_INT-stable][Stable build] -> Queue new build
    - Copy the version of Deloitte.TIP.Portal.UI created at build on NuGet Packager step on `Successfully created package` line

**2. Veracode Scan**
1. Build [NG_Bower_Portal_Veracode](https://dtstac.visualstudio.com/PlatformCommon/Support%20Team/_build/index?context=allDefinitions&path=%5CUISpaContainer%5CNugets&definitionId=887&_a=completed)
   - can take up to 5 hours
   - passing score is 80  
1. Check the build results
   - in case of score is < 80 and build not passed, investigate and fix issues. Notify Team Lead.
   - in case of score is > 80 but lower that previous scan, you should investigate the reason and contact Team Lead and if necessary Product Owner to set priority for the investigation
   - in case of score is equal or higher than the previous, you can proceed with release notes and publish changelog on UIReference

**3. [Update Portal module](https://dtstac.visualstudio.com/PlatformCommon/Support%20Team/_versionControl?path=%24%2FPlatformCommon%2FDev%2FPortal%2Fsrc%2FDeloitte.TIP.Portal.Frontend%2FREADME.md&_a=preview)**

**4. Update UIReference**
1. Update `tip.ref\Changelog-Portal.md` at DEV.

**5. Communicate**
1. Communicate to QA and BA list of PBIs and package number.
1. Wait for QAs approval. UISpaContainer and Portal INT and DEV should be syncronized.
1. Send notification letter to all of the teams.


[Stable build]:[https://dtstac.visualstudio.com/PlatformCommon/Support%20Team/_build/index?context=allDefinitions&path=%5CUISpaContainer%5CNugets&definitionId=207&_a=completed]

##### Style Guide
1. Use [ESlint](https://eslint.org/):
  - Installation: `$ npm install -g eslint`
  - Usage:
    - CLI: `$ eslint --fix Deloitte.Portal.Frontend\app\**\*.js`. It should be less than `2600` errors
    - package for IDE: [Atom](https://atom.io/packages/linter-eslint), [Sublime](https://packagecontrol.io/packages/ESLint), Webstorm, etc
2. Follow [AngularJS Style Guide](https://github.com/johnpapa/angular-styleguide/blob/master/a1/README.md#angular-1-style-guide)

### Troubleshooting
```
'X' is not recognized as an internal or external command, operable program or batch file.
```
Go to "System Properties - Environment Variables" -> System variables -> PATH should contains:
`C:\Ruby22-x64\bin;C:\Python27\;C:\Python27\Scripts;C:\Program Files\nodejs\;C:\Program Files\Git\cmd;` (and others...)

```
TRACKER : error TRK0005: Failed to locate: "CL.exe". The system cannot find the file specified.
```
1. Open VS 2015
2. File -> New -> Project -> Visual C++ -> Install Visual C++ components
