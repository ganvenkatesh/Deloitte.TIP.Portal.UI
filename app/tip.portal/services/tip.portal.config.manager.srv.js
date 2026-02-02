'use strict';
/**
 * Service configManager.
 *
 * Method: getEndpoints() returns promise with endpoints string array.
 * This method have optional 'options' parameter object with properties local = true and localPath = 'some/path/toLocalEndpointConfig.json'
 * If you set only '{local=true}' then this method will take predefined local path from TIPUI_CONFIG: CONFIG.TIPUI_CONFIG.LOCAL_ENDPOINT_CONFIG
 * If options parameter object is not defined this method will take endpoints config from predefined remote path from TIPUI_CONFIG: REMOTE_ENDPOINT_CONFIG
 * Preloaded data: configManager.endpointsObjects
 * full list of endpoints config data like: {
		"id":"c9a71a7e-d8c0-e3bf-9da4-d121fc22d799",
		"name":"Platform",
		"corsURLs":[
			"https://nol-uat.taxtip.deloittehosting.com/tipcore"
		],
		"url":"https://nol-uat.taxtip.deloittehosting.com/tipcore",
		"endpoint":"https://nol-uat.taxtip.deloittehosting.com/tipcore"
	}
 * Preloaded data: configManager.endpoints (array of endpoints names)
 *
 * Method: getUser() - returns promise which resolves with logged in user object (modules, roles and etc.)
 * P.S this method is called on configuration loading when application is loaded first time, so there is no need to call it again.
 * Preloaded data: configManager.user (holds logged in user data)
 *
 * Method: getUserModules() - returns promise which resolves to logged in user modules string array.
 *
 * Method: getUserRoles() - returns promise which resolves to logged in user roles string array.
 *
 * Method: getEndpointObjectByModuleID(ID) returns array of endpoint objects by module id.
 *
 * Method: getModulesByAuthorizedUser() returns string array of modules id's according to user permissions.
 *
 * Method: hasUserFullAccess() returns promise which resolves to boolean value.
 */

angular.module('tip.portal')
    .service('portalConfigManager', [
        'CONFIG',
        '$http',
        '$q',
        '$injector',
        'portalConfig',
        'tipSecurity',
        function (CONFIG,
                  $http,
                  $q,
                  $injector,
                  portalConfig,
                  tipSecurity) {

            var service = {};
            service.endpoints = undefined;
            service.endpointsObjects = undefined;
            service.user = undefined;

            service.getUser = function () {
                var deferred = $q.defer();
                $http.get(CONFIG.SET_OF_URLS.AUTHORIZATION).then(function (user) {
                    if (angular.isUndefined(user.data) || user.data === null) {
                        var tipNotification = $injector.get('tipNotification');
                        tipNotification.showToasterMessage('Error while authorization process', 'danger', null, true, 6000);
                        return;
                    }
                    service.user = user.data;
                    service.userRoles = user.data.roles;
                    service.fullAccess = user.data.fullAccess;
                    deferred.resolve(service.user);
                    tipSecurity.loadPermissions(user.data.authorizationStatements);
                    tipSecurity.setFullAccess(user.data.fullAccess);
                    /*console.log(tipSecurity.hasPermissions(tipSecurity.ACTION.READ, tipSecurity.RESOURCE_TYPE.PRESET, tipSecurity.SECURABLE_TYPE.PRESET, ['8ddc88fc-2d24-4623-ba89-65fa3e5d20e4', '8bb7eb0a-867d-4d49-8e4e-c0c6c62ef90c']));
                    console.log(tipSecurity.RESOURCE_TYPE);
                    console.log(tipSecurity.getUIComponentsList());*/
                });
                return deferred.promise;
            };

            service.getEndpoints = function () {
                var endpointsDeferred = $q.defer();

                if (angular.isUndefined(service.endpoints)) {
                    var _path = CONFIG.SET_OF_URLS.TIPCORE_ENDPOINT + 'uiservices/api/tip/v1/ui/modules/configuration';
                    var localEndpointConfig = portalConfig.getLocalEndpointConfig();
                    if (angular.isDefined(localEndpointConfig)) {
                        _path = localEndpointConfig;
                    }
                    $http.get(_path).then(function (endpoints) {
                        service.endpointsObjects = endpoints.data;

                        /* Building ENV endpoints object */
                        var ANA_ENDPOINT = service.getEndpointObjectByModuleID('98e052a4-b764-4229-8d5c-d0e9f08e4fb3').endpoint; //AA module ID
                        var CC_ENDPOINT = service.getEndpointObjectByModuleID('f2d13e71-2451-4071-bfd9-18c100724bcd') && service.getEndpointObjectByModuleID('f2d13e71-2451-4071-bfd9-18c100724bcd').endpoint; //CC module ID
                        var AUTHORIZATION = ANA_ENDPOINT + '/api/v1/authorization';

                        CONFIG.SET_OF_URLS.ANA_ENDPOINT = ANA_ENDPOINT;
                        CONFIG.SET_OF_URLS.CC_ENDPOINT = CC_ENDPOINT;
                        CONFIG.SET_OF_URLS.AUTHORIZATION = AUTHORIZATION;

                        CONFIG.SET_OF_URLS.TIPCORE_ENDPOINT_FILE_MANAGEMENT = CONFIG.SET_OF_URLS.TIPCORE_ENDPOINT + 'files';
                        CONFIG.SET_OF_URLS.TIPCORE_ENDPOINT_MESSAGING = CONFIG.SET_OF_URLS.TIPCORE_ENDPOINT + 'messaging';
                        CONFIG.SET_OF_URLS.TIPCORE_ENDPOINT_PRESETS = CONFIG.SET_OF_URLS.TIPCORE_ENDPOINT + 'presets';
                        CONFIG.SET_OF_URLS.TIPCORE_ENDPOINT_UI_SERVICES = CONFIG.SET_OF_URLS.TIPCORE_ENDPOINT + 'uiservices';

                        service.endpoints = (endpoints.data.map(function (item) {
                            return item.endpoint;
                        }));
                        endpointsDeferred.resolve();
                    }, function (error) {
                        //console.log(error);
                    });

                } else {
                    endpointsDeferred.resolve(service.endpoints);
                }

                return endpointsDeferred.promise.then(function () {
                    return service.endpoints;
                });
            };


            service.getUserRoles = function () {
                var deferred = $q.defer();
                deferred.resolve(service.user.roles);
                return deferred.promise;
            };

            service.getEndpointObjectByModuleID = function (id) {
                return service.endpointsObjects.filter(function (item) {
                    return item.id === id;
                })[0];
            };

            service.hasUserFullAccess = function () {
                var deferred = $q.defer();
                deferred.resolve(service.user.fullAccess);
                return deferred.promise;
            };

            return service;

        }]).run(function () {
    //tipContext.registerLoader(configManager.getUser);
});
