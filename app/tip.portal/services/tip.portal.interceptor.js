'use strict';

/**
 * @class tipInterceptors
 * @classdesc Interceptor wrapper which allows to register business logic functions and evaluate them after interception
 * (Just by registering interceptor in submodule wont work because of ocLazyLoading)
 * @memberof tip.portal.config
 * @namespace tip.portal.config
 */

angular.module('tip.portal.config')
    .factory('tipInterceptors', ['$q', function ($q) {

        var responseErrorFunctions = [];
        var responseFunctions = [];
        var requestFunctions = [];
        var requestErrorFunctions = [];

        return {

            request: function(request){
                requestFunctions.forEach(function (fn) {
                    fn(request);
                });
                return request;
            },
            requestError: function (requestError) {
                requestErrorFunctions.forEach(function (fn) {
                    fn(requestError);
                });
                return $q.reject(requestError);
            },
            response: function (response) {
                responseFunctions.forEach(function (fn) {
                    fn(response);
                });
                return response;
            },
            responseError: function (responseError) {
                responseErrorFunctions.forEach(function (fn) {
                    fn(responseError);
                });
                return $q.reject(responseError);
            },

            setResponseErrorFunction: function (fn) {
                responseErrorFunctions.push(fn);
            },
            setRequestErrorFunction: function (fn) {
                requestErrorFunctions.push(fn);
            },
            setRequestFunction: function (fn) {
                requestFunctions.push(fn);
            },
            setResponseFunction: function (fn) {
                responseFunctions.push(fn);
            }

        };
    }]);
