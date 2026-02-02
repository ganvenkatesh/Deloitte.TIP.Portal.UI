(function () {
    'use strict';

    var DELOITTE_USER = 'Deloitte',
        NON_DELOITTE_USER = 'Non-Deloitte',
        SERVICE_USER = 'Service';

    var ACCOUNT_TYPES_ARR = [{
        value: 0,
        text: 'Undefined'
    }, {
        value: 1,
        text: DELOITTE_USER
    }, {
        value: 2,
        text: NON_DELOITTE_USER
    }, {
        value: 3,
        text: SERVICE_USER
    }];

    var ACCOUNT_TYPE_BY_NAME = {};
    ACCOUNT_TYPES_ARR.forEach(function (item) {
        ACCOUNT_TYPE_BY_NAME[item.text.toLowerCase()] = item.value;
        ACCOUNT_TYPE_BY_NAME[item.text] = item.value;
    });

    var USER_STATUS_ARR = [{
        value: 'Enabled',
        text: 'Enabled'
    }, {
        value: 'Disabled',
        text: 'Disabled'
    }];

    function UserService(httpService) {
        return {
            resendExternalUserInvite: function (userId) {
                return httpService.put('externalUsers(' + userId + ')/ResendExternalUserInvite()');
            },
            sendPasswordReset: function (userId) {
                return httpService.put('externalUsers(' + userId + ')/ResetExternalUserPassword()');
            },
            sendMFAReset: function(userId){
                return httpService.put('externalUsers(' + userId + ')/ResetMfa()');
            },
            sendMfaAppLink: function(userId) {
                return httpService.post('externalUsers(' + userId + ')/SendMfaAppLink');
            },
            revokeMfaApp: function(userId) {
                return httpService.post('externalUsers(' + userId + ')/RevokeMfaApp');
            },
            resendActivationLink: function (userId,sendEmail) {
                return httpService.post('externalUsers(' + userId + ')/ResendActivationLink(sendEmail='+ sendEmail +')');
              },
            UpdateUserStatus: function (userId,status) {
                var quotedStatus = "\'" + status + "\'"
                return httpService.post('externalUsers(' + userId + ')/UpdateUserStatus(Status='+ quotedStatus +')');
              },
            sendCiamInvite: function(userId, ciamInvite) {
                return httpService.post('externalUsers(' + userId + ')/SendCiamInviteToTipUser', ciamInvite);
            },
            approveRejectExternalUsers: function (userId, approved) {
                return httpService.put('externalUsers/ApproveRejectExternalUsers',
                    {
                        request: {
                            users: [{
                                id: userId,
                                approved: approved
                            }]
                        }
                    }
                );
            },
            createNonDeloitteUser: function (user) {
                return httpService.post('externalUsers', user);
            },
            createProviderUser: function (user) {
              return httpService.post('externalProviderUsers', user);
            },
            changeProvider: function (tipUserId, providerId, providerUserId) {
              return httpService.put('externalUsers/ChangeProvider()', {
                request: {
                  tipUserId: tipUserId,
                  providerId: providerId,
                  providerUserId: providerUserId
                }
              });
            },
            getAccountTypes: function () {
                return ACCOUNT_TYPES_ARR;
            },
            getNonDeloitteUserType: function () {
                return ACCOUNT_TYPE_BY_NAME[NON_DELOITTE_USER];
            },
            getUserStatuses: function () {
                return USER_STATUS_ARR;
            },
            getUserCiamDetails: function(userId) {
                return httpService.get('externalUsers(' + userId + ')/CiamDetails');
            },
            setAsTipAdmin: function (userId,tipAdmin) {
                return httpService.put('internalUsers(' + userId + ')/SetAsTipAdmin(TipAdmin='+ tipAdmin +')');
            }
        };
    }

    UserService.$inject = ['tip.portal.components.aa.api.httpService'];

    angular.module('tip.portal.components.aa.api').factory('tip.portal.components.aa.api.user-service', UserService);
})();
