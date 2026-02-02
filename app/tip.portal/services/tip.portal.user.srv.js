'use strict';

/**
 * @class User
 * @description Service for retrieving user info
 * @member tip.portal
 * @namespace tip.portal.user
 */

angular.module('tip.portal.user',[]).service('User',['$http', 'CONFIG', function ($http, CONFIG) {

    var service = {};

    service.profile = {};


    /**
     * @function profile
     * @description returns promise which resolves in user profile data
     * @member user
     * @param {String} guid - User GUID
     * @return {Promise} - Promise which resolves user profile data
     */

    service.getProfile = function () {
        return   $http.get(CONFIG.SET_OF_URLS.ANA_ENDPOINT+'/api/v1/self/profile').then(function (response) {
            service.profile = response.data;
            service.profile.modules = _.orderBy(service.profile.modules, 'name', 'asc');
            return service.profile;
        });
    };


    return service;

}]);
