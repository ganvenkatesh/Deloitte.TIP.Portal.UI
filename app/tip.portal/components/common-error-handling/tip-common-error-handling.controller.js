'use strict';

/**
 * @class TipErrorPageCtrl
 * @classdesc Error modal Controller
 * @memberof angular_module.tipui
 * @namespace tipui.common
 */
angular.module('tip.portal.components.common-error-handling')
    .controller('TipErrorPageCtrl', ['$scope', '$state', '$rootScope', '$location', 'CONFIG', 'portalConfig', 'portalNavigation', function ($scope, $state, $rootScope, $location, CONFIG, portalConfig, portalNavigation) {
        $scope.error = {};
        $scope.message = '';

        if ($state.params.status !== null) {
            $scope.error.status = parseInt($state.params.status);
        }
        switch ($scope.error.status) {
            case 401:
                $scope.error.title = 'Unauthorized: Authentication is required.';
                $scope.error.description = 'You are not authenticated. More than likely this indicates that a username and password was required to access this page, and you didn\'t enter the correct pair.';
                $scope.error.contactUsLink = 'Contact Us.';
                break;
            case 403:
                $scope.error.title = 'Forbidden: Access is denied.';
                $scope.error.description = 'You do not have permission to view this information. If you want to request access, please';
                $scope.error.contactUsLink = 'Contact Us.';
                break;
            case 404:
                $scope.error.title = 'Not Found: Page not found.';
                $scope.error.description = 'The system understands what you\'re requesting, but it cannot find the specific page.  More than likely the information has been moved to another location. If you need help locating the information, please';
                $scope.error.contactUsLink = 'Contact Us.';
                break;
            case 408:
                $scope.error.title = 'Request Time-Out.';
                $scope.error.description = 'The system understands you\'re request, but it is too big to deliver in a timely fashion. If you would like to report this issue, please';
                $scope.error.contactUsLink = 'Contact Us.';
                break;
            case 500:
                $scope.error.title = 'Server Error.';
                $scope.error.description = 'There is a configuration issue between this application and the server.  This issue is being addressed, but if you have any questions or concerns, please';
                $scope.error.contactUsLink = 'Contact Us.';
                break;
            default:
                $scope.error.title = 'Bad Request.';
                $scope.error.description = 'There is something syntactically wrong with the request from the browser to the server. Retype the URL, paying close attention to letter case and special characters.';
                $scope.error.contactUsLink = 'Contact Us.';
        }
        $scope.goHome = function () {
            var home = portalConfig.getCurrentModuleHomeState();
            home ? $state.go(home) : $rootScope.$broadcast('MODULE_CHANGED', CONFIG.MODULES[Object.keys(CONFIG.MODULES)[0]]);
        };
        $scope.getBackAvailable = function () {
            return history.length > 4;
        };
        $scope.goHomeAvailable = function () {
            return angular.isDefined(_.find(portalNavigation.getUserModules(), function (module) {
                return module.id === portalConfig.getCurrentModuleID();
            }));
        };
        $scope.contactUs = function () {
            $scope.message = generalErrorMessage();
            var contactUstState = angular.isDefined(CONFIG.COMMON_ERROR_HANDLING.CONTACT_US_STATE) ? CONFIG.COMMON_ERROR_HANDLING.CONTACT_US_STATE : portalConfig.getCurrentModuleRootState() + '.support.contact-us';
            $state.go(contactUstState, {message: $scope.message});
        };
        $scope.goBack = function () {
            // fix for DEMO site
            if ($location.path() === '/framework/tip-error-handler-http') {
                $state.go('tip.tip-error-handler-http', {}, {location: 'replace'});
                return;
            }
            if ($scope.getBackAvailable()) {
                history.go(-1);
            }
        };

        $scope.isContactUsDefined = function () {
            return angular.isDefined(CONFIG.COMMON_ERROR_HANDLING.CONTACT_US_STATE);
        };

        function generalErrorMessage() {
            {
                var unknown = '-';

                // screen
                var screenSize = '';
                if (screen.width) {
                    var width = (screen.width) ? screen.width : '';
                    var height = (screen.height) ? screen.height : '';
                    screenSize += '' + width + ' x ' + height;
                }

                // browser
                var nVer = navigator.appVersion;
                var nAgt = navigator.userAgent;
                var browser = navigator.appName;
                var version = '' + parseFloat(navigator.appVersion);
                var majorVersion = parseInt(navigator.appVersion, 10);
                var nameOffset, verOffset, ix;

                // Opera
                if ((verOffset = nAgt.indexOf('Opera')) !== -1) {
                    browser = 'Opera';
                    version = nAgt.substring(verOffset + 6);
                    if ((verOffset = nAgt.indexOf('Version')) !== -1) {
                        version = nAgt.substring(verOffset + 8);
                    }
                }
                // Opera Next
                if ((verOffset = nAgt.indexOf('OPR')) !== -1) {
                    browser = 'Opera';
                    version = nAgt.substring(verOffset + 4);
                }
                // MSIE
                else if ((verOffset = nAgt.indexOf('MSIE')) !== -1) {
                    browser = 'Microsoft Internet Explorer';
                    version = nAgt.substring(verOffset + 5);
                }
                // Chrome
                else if ((verOffset = nAgt.indexOf('Chrome')) !== -1) {
                    browser = 'Chrome';
                    version = nAgt.substring(verOffset + 7);
                }
                // Safari
                else if ((verOffset = nAgt.indexOf('Safari')) !== -1) {
                    browser = 'Safari';
                    version = nAgt.substring(verOffset + 7);
                    if ((verOffset = nAgt.indexOf('Version')) !== -1) {
                        version = nAgt.substring(verOffset + 8);
                    }
                }
                // Firefox
                else if ((verOffset = nAgt.indexOf('Firefox')) !== -1) {
                    browser = 'Firefox';
                    version = nAgt.substring(verOffset + 8);
                }
                // MSIE 11+
                else if (nAgt.indexOf('Trident/') !== -1) {
                    browser = 'Microsoft Internet Explorer';
                    version = nAgt.substring(nAgt.indexOf('rv:') + 3);
                }
                // Other browsers
                else if ((nameOffset = nAgt.lastIndexOf(' ') + 1) < (verOffset = nAgt.lastIndexOf('/'))) {
                    browser = nAgt.substring(nameOffset, verOffset);
                    version = nAgt.substring(verOffset + 1);
                    if (browser.toLowerCase() === browser.toUpperCase()) {
                        browser = navigator.appName;
                    }
                }
                // trim the version string
                if ((ix = version.indexOf(';')) !== -1) version = version.substring(0, ix);
                if ((ix = version.indexOf(' ')) !== -1) version = version.substring(0, ix);
                if ((ix = version.indexOf(')')) !== -1) version = version.substring(0, ix);

                majorVersion = parseInt('' + version, 10);
                if (isNaN(majorVersion)) {
                    version = '' + parseFloat(navigator.appVersion);
                    majorVersion = parseInt(navigator.appVersion, 10);
                }

                // mobile version
                var mobile = /Mobile|mini|Fennec|Android|iP(ad|od|hone)/.test(nVer);

                // cookie
                var cookieEnabled = (navigator.cookieEnabled);

                if (typeof navigator.cookieEnabled === 'undefined' && !cookieEnabled) {
                    document.cookie = 'testcookie';
                    cookieEnabled = (document.cookie.indexOf('testcookie') !== -1);
                }

                // system
                var os = unknown;
                var clientStrings = [
                    {s: 'Windows 10', r: /(Windows 10.0|Windows NT 10.0)/},
                    {s: 'Windows 8.1', r: /(Windows 8.1|Windows NT 6.3)/},
                    {s: 'Windows 8', r: /(Windows 8|Windows NT 6.2)/},
                    {s: 'Windows 7', r: /(Windows 7|Windows NT 6.1)/},
                    {s: 'Windows Vista', r: /Windows NT 6.0/},
                    {s: 'Windows Server 2003', r: /Windows NT 5.2/},
                    {s: 'Windows XP', r: /(Windows NT 5.1|Windows XP)/},
                    {s: 'Windows 2000', r: /(Windows NT 5.0|Windows 2000)/},
                    {s: 'Windows ME', r: /(Win 9x 4.90|Windows ME)/},
                    {s: 'Windows 98', r: /(Windows 98|Win98)/},
                    {s: 'Windows 95', r: /(Windows 95|Win95|Windows_95)/},
                    {s: 'Windows NT 4.0', r: /(Windows NT 4.0|WinNT4.0|WinNT|Windows NT)/},
                    {s: 'Windows CE', r: /Windows CE/},
                    {s: 'Windows 3.11', r: /Win16/},
                    {s: 'Android', r: /Android/},
                    {s: 'Open BSD', r: /OpenBSD/},
                    {s: 'Sun OS', r: /SunOS/},
                    {s: 'Linux', r: /(Linux|X11)/},
                    {s: 'iOS', r: /(iPhone|iPad|iPod)/},
                    {s: 'Mac OS X', r: /Mac OS X/},
                    {s: 'Mac OS', r: /(MacPPC|MacIntel|Mac_PowerPC|Macintosh)/},
                    {s: 'QNX', r: /QNX/},
                    {s: 'UNIX', r: /UNIX/},
                    {s: 'BeOS', r: /BeOS/},
                    {s: 'OS/2', r: /OS\/2/},
                    {s: 'Search Bot', r: /(nuhk|Googlebot|Yammybot|Openbot|Slurp|MSNBot|Ask Jeeves\/Teoma|ia_archiver)/}
                ];
                for (var id in clientStrings) {
                    var cs = clientStrings[id];
                    if (cs.r.test(nAgt)) {
                        os = cs.s;
                        break;
                    }
                }

                var osVersion = unknown;

                if (/Windows/.test(os)) {
                    osVersion = /Windows (.*)/.exec(os)[1];
                    os = 'Windows';
                }

                switch (os) {
                    case 'Mac OS X':
                        osVersion = /Mac OS X (10[\.\_\d]+)/.exec(nAgt)[1];
                        break;

                    case 'Android':
                        osVersion = /Android ([\.\_\d]+)/.exec(nAgt)[1];
                        break;

                    case 'iOS':
                        osVersion = /OS (\d+)_(\d+)_?(\d+)?/.exec(nVer);
                        osVersion = osVersion[1] + '.' + osVersion[2] + '.' + (osVersion[3] | 0);
                        break;
                }

                // flash (you'll need to include swfobject)
                /* script src="//ajax.googleapis.com/ajax/libs/swfobject/2.2/swfobject.js" */
                var flashVersion = 'no check';
                if (typeof swfobject !== 'undefined') {
                    var fv = swfobject.getFlashPlayerVersion();
                    if (fv.major > 0) {
                        flashVersion = fv.major + '.' + fv.minor + ' r' + fv.release;
                    } else {
                        flashVersion = unknown;
                    }
                }
            }

            return 'OS: ' + os + ' ' + osVersion + '\n' +
                'Browser: ' + browser + ' ' + majorVersion +
                ' (' + version + ')\n' +
                'Mobile: ' + mobile + '\n' +
                'Flash: ' + flashVersion + '\n' +
                'Cookies: ' + cookieEnabled + '\n' +
                'Screen Size: ' + screenSize + '\n\n' +
                'Full User Agent: ' + navigator.userAgent;
            /* screen: screenSize,
              browser: browser,
              browserVersion: version,
              browserMajorVersion: majorVersion,
              mobile: mobile,
              os: os,
              osVersion: osVersion,
              cookies: cookieEnabled,
              flashVersion: flashVersion */
        }
    }])
;
