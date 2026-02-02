(function () {
    'use strict';

    angular.module('tip.portal.components.aa.end-point', [])
        .factory('tip.portal.components.aa.end-point.end-point-service', endPointService);

    endPointService.$inject = ['tip.portal.components.aa.config-service'];

    function endPointService(configService) {
        var apiEndPoint = configService.endPointAa,
            apiEndPointCc = configService.endPointCc;

        return {
            userSelfManagement: {
                // rests below (userSelfManagement) are not an o-data requests
                profile: {
                    get: apiEndPoint + 'self/profile',
                    put: apiEndPoint + 'self/profile'
                },
                changePassword: {
                    post: apiEndPoint + 'self/changePassword'
                },
                modules: {
                    get: apiEndPoint + 'self/modules'
                },
                acceptTermsOfUse: {
                    post: apiEndPoint + 'self/acceptTermsOfUse'
                }
            },
            clientRules: {
                get: apiEndPoint + 'clientRules',
            },
            clients: {
                get: apiEndPoint + 'clients',
                put: apiEndPoint + 'clients',
                post: apiEndPoint + 'clients',
                delete: apiEndPoint + 'clients'
            },
            assignedModules: {
                get: apiEndPoint + 'users'
            },
            modules: {
                get: apiEndPoint + 'modules',
                put: apiEndPoint + 'modules',
                post: apiEndPoint + 'modules',
                delete: apiEndPoint + 'modules'
            },
            scopes: {
                get: apiEndPoint + 'scopes'
            },
            roles: {
                get: apiEndPoint + 'roles'
            },
            groups: {
                get: apiEndPoint + 'groups'
            },
            entity: {
                sendPasswordReset: apiEndPoint + 'externalUsers({id})/ResetExternalUserPassword()',
                sendEmailInvite: apiEndPoint + 'externalUsers({id})/ResendExternalUserInvite()',
                createNonDeloitteUser: apiEndPoint + 'externalUsers',
                deloitteUser: apiEndPoint + 'internalUsers',
                nonDeloitteUser: apiEndPoint + 'externalUsers',
            },
            localClients: {
                get: apiEndPointCc + 'clients/odata/LocalClients',
            },
            globalClients: {
                get: apiEndPointCc + 'clients/odata/GlobalClients/Search',
            },
            ccCountries: {
                get: apiEndPointCc + 'jurisdictions/odata/Countries',
            },
            authstatements: {
                get: apiEndPoint + 'authstatements',
                put: apiEndPoint + 'authstatements',
                post: apiEndPoint + 'authstatements',
                delete: apiEndPoint + 'authstatements'
            },
            permissions: {
                get: apiEndPoint + 'permissions'
            },
            user: {
                get: apiEndPoint + 'users',
                getAuthStatements: function (id) {
                    return apiEndPoint + '/users(' + id + ')/authStatements';
                },
                getGroups: function (id) {
                    return apiEndPoint + '/users(' + id + ')/groups';
                },
                putGroupsToUser: function (id) {
                    return apiEndPoint + '/users(' + id + ')/AssignUserToGroup()';
                }
            },
            userReport: {
                get: apiEndPoint + 'userreport'
            },
            userRoleReport: {
                get: apiEndPoint + 'userinforeport'
            },
            serviceUsers: {
                get: apiEndPoint + 'serviceUsers',
                put: apiEndPoint + 'serviceUsers',
                post: apiEndPoint + 'serviceUsers'
            },
            providers: {
                get: apiEndPoint + 'providers'
            },
            clientProviders: {
                get: apiEndPoint + 'clientProviders/providers'
            }
        };
    }
})();
