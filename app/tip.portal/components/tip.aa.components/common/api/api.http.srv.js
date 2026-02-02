(function () {
    'use strict';

    angular.module('tip.portal.components.aa.api')
        .factory('tip.portal.components.aa.api.httpService', HttpService);

    HttpService.$inject = ['$http', '$q', 'tip.portal.components.aa.config-service'];

    function HttpService($http, $q, configService) {
        var api = {
            apiEndPoint: configService.endPointAa
        };
        var baseUrl = api.apiEndPoint;
        var reqTypes = {
                post: 'POST',
                get: 'GET',
                put: 'PUT',
                delete: 'DELETE'
            };

        return {
            get: function (url, typeApi) {
                baseUrl = api['apiEndPoint' + (typeApi || '')];
                return _runReq(url, reqTypes.get);
            },
            post: function (url, data, typeApi) {
                baseUrl = api['apiEndPoint' + (typeApi || '')];
                return _runReq(url, reqTypes.post, data);
            },
            put: function (url, data, typeApi) {
                baseUrl = api['apiEndPoint' + (typeApi || '')];
                return _runReq(url, reqTypes.put, data);
            },
            delete: function (url, typeApi) {
                baseUrl = api['apiEndPoint' + (typeApi || '')];
                return _runReq(url, reqTypes.delete);
            }
        };

        function _constructUrl(url) {
            if(url.indexOf('http') === 0){
                return url;
            }else {
                return baseUrl + url;
            }
        }

        function getHeaders() {
            return {
            };
        }

        function _runReq(url, type, data) {
            var deferred = $q.defer(),
                req = {
                    method: type,
                    url: _constructUrl(url),
                    headers: getHeaders()
                };

            data && (req.data = data);

            $http(req).then(
                function (data) {
                    deferred.resolve(data.data);
                },
                function (data, status) {
                    deferred.reject({status: 'error', xhr: data});
                }
            );

            return deferred.promise;
        }
    }
})();
