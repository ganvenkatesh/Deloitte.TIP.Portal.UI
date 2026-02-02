'use strict';

/**
 * @class tipSecurity
 * @description Service for UI security trimming
 * @member tip.portal
 * @namespace tip.portal.security
 */

angular.module('tip.portal.security', []).provider('tipSecurity', [function () {

    var self = this;

    /* Initial auth_statements which will be loaded on application initial load */
    var AUTH_STATEMENTS = [];
    /* Constructed Permission's list */
    /*
    {
        action: {ActionID},
        resourceType: {ResourceTypeID},
        securableSetType: {SecurableSetTypeID},
        securableSet: [SecurableItemsID's list]
    }
    */
    var PERMISSIONS = [];

    /* Does User has full access */
    var FULL_ACCESS = false;

    /* Actions enum object which will never change*/
    // BuildDeploy/AA/Configurations/Permissions/DEV/AA.xml for details
    self.ACTION = {
        READ: '071BABDC-C5EF-402B-BE83-7CF4A5C64DFF',
        //READ: '071babdc-c5ef-402b-be83-7cf4a5c64dff',
        CREATE: '98d6d14c-a5b5-4a1c-a6c8-1699c91b065f',
        MANAGE: '9b948e07-2407-4493-b70a-929ed922f11e',
        DELETE: 'b4b1da58-e5aa-40f6-a69f-4eed01e59535',
        UPDATE: '81c52a5c-374f-46a9-980c-2b76148265c0',
        SHOW: 'b1e114a6-40cc-48bb-b4a1-6a725427572e',
        HIDE: '42cab76b-e7c0-4599-82b8-4dfcee8b358b',
        VALIDATE: '9001ce53-1eae-42ca-bab4-fff3a68f8c91',
        CONFIGURE: 'df683d55-6805-460f-9bea-0718a8ac8883',
        IMPERSONATE: '26F58FCD-9E55-4D77-B178-1E2309718553'
    };

    /* Resource types enum object which will never change*/

    self.RESOURCE_TYPE = {
        //cc
        ENTITY: '6f466fa6-b227-49da-830c-4f3125065596',
        CITY: '889506e1-6c0f-4461-a9aa-52d5fafa89c3',
        PROCESS: 'ccb208bf-002c-40c5-a052-6fe7b8ae7d78',
        GLOBAL_CLIENT: '01c3c7de-2856-4665-90bc-a614caf335cd',
        SUB_JURISDICTION: '62479708-d190-47db-93f0-ab5d28dbeb8d',
        COUNTRY: '9e497da8-58f7-4564-be4b-bc072bbb314d',
        LOCAL_CLIENT: 'c5831702-15ed-483d-8253-c890e3f97dae',
        //987Analyzer
        ANALYZER_CALCULATION: '21205d29-f28b-4ad3-b16d-de798fb552cc',
        ANALYZER_ROLL_OVER: '75117aa8-ac60-4a33-8d93-6ccc5d35c99f',
        ANALYZER_LEM: 'cd8b9c7a-933b-48bb-882f-4e55134b1a19',
        ANALYZER_DASHBOARD: 'da673509-1bc1-4d70-b2e3-1ad97a096f96',
        ANALYZER_TAX_YEAR: '7a018ab7-1164-48bf-b7c5-21151c1b3dad',
        ANALYZER_ENTITY: '0434e606-9faa-40f5-ae71-9ab38ea05b26',
        ANALYZER_TAX_PERIOD: '9bbc4940-4cd4-4a44-b61e-996c0a0329a9',
        ANALYZER_FX: 'e2045c89-dc5e-4c96-8252-0efef1a8ba57',
        CLIENT: 'd0f3b4a0-e9f9-4fe6-a0c8-ef40bc0d1b89',
        //sds
        SDS_ENTITY: '53e7b8e2-6d90-42e8-8a42-2279141b33c6',
        SDS_CLIENT: '062d239d-6edf-447e-8580-e87e27cf028c',
        SDS_JURISDICTION: '5499b9f4-4890-4d74-bc7c-dec4951fb6ba',
        SDS_CITY: 'aab87d8a-d06c-4264-a18d-f2d2e0fd7c41',
        //xlt
        TRANSFORMATION_RESULT: '0c31127b-f9d4-4d12-abb8-9ab983708d79',
        TRANSFORMATION: '3fe5dc8e-56ee-4c34-afc6-a3063d854633',
        //LATAD
        LATAD_DASHBOARD: '8BC20CC8-5E38-4C38-81E4-5185BF55B0F3',
        LATAD_DASHBOARD_TYPE: '8bc20cc8-b46e-451c-a176-5185bf55b0f3',
        LATAD_TILE: '8bc20cc8-0717-4dd7-885a-5185bf55b0f3',
        LATAD_LABEL: '8BC20CC8-A06E-4687-97E2-5185BF55B0F3',
        LATAD_INPUT_FILE: '8BC20CC8-34EF-46B5-AC1A-5185BF55B0F3',
        LATAD_TEMPLATE: '8BC20CC8-FB9E-43D2-ADBC-5185BF55B0F3',
        //TAD
        TAD_DASHBOARD: 'DF36B32D-5E38-4C38-81E4-FC7A640340B4',
        TAD_DASHBOARD_TYPE: 'df36b32d-b46e-451c-a176-fc7a640340b4',
        TAD_TILE: 'df36b32d-0717-4dd7-885a-fc7a640340b4',
        TAD_LABEL: 'DF36B32D-A06E-4687-97E2-FC7A640340B4',
        TAD_INPUT_FILE: 'DF36B32D-34EF-46B5-AC1A-FC7A640340B4',
        TAD_TEMPLATE: 'DF36B32D-FB9E-43D2-ADBC-FC7A640340B4',
        //platform
        AUDIT: 'ADC5DEBE-9C8C-4ED3-AF67-2E86BC620EF6',
        PLATFORM: 'd3a1374d-47d9-4c53-9744-635f781cc331',
        //NOL
        NOL_CLIENT_SYSTEM_RULES: '0586939B-B0C6-4E54-9A9E-0604893732D7',
        NOL_JURISDICTION_SYSTEM_RULES: 'AB59E4BF-227E-460A-BD5E-1596D5DD7AF3',
        NOL_HIERARCHY: 'E6232280-3864-4F59-9E5E-1BE99D1EDEE0',
        NOL_USER_REPORTS: '3A5F8B79-909A-4332-A167-37EFF849D158',
        NOL_ADJUSTMENT: 'EFFF4ECE-2D9C-499B-8562-4789C5C3B7C4',
        NOL_CLIENT_REPORTS: 'D3E3ED0F-CB43-4C3C-8C82-5F0D3031BE17',
        NOL_SET_STATUS: 'A06497B8-593D-481A-88D7-6171562C6E70',
        NOL_LOCK_OPEN: '78CB29F6-4136-4783-ADB5-67740155E909',
        NOL_APPORTIONMENT: '7C84B2FE-6F73-4FF6-8FF5-67C3A6A4E929',
        NOL_EXAGO_DESIGNER: 'FE493D47-232D-41EE-A2AC-6DA4B715C004',
        NOL_DATA_REMOVAL: 'C701583D-26B8-40B4-B344-770EC91D3849',
        NOL_STANDART_REPORTS: '5DA587B4-0A50-4AEC-B980-7D3FF3BE1611',
        NOL_SRLY: 'E83B74C9-86EF-443C-B00C-808150F3CA7F',
        NOL_DELOITTE_WIP_REPORTS: '464207BD-03C8-4515-8F9D-87138C08831F',
        NOL_ANALYTICS: 'E43BC15F-EC84-4A70-9B46-8A04E229DA59',
        NOL_FINANCIAL: '5CDBF523-FED1-4A0D-BCD9-9100B60E0684',
        NOL_CROSS_CLIENT_REPORTS: '294DBF74-2BD8-42C5-8A79-91045198E95F',
        NOL_LIMITS: '12F877FE-506B-4936-B612-95901F8FFF26',
        NOL: 'D48FBDDA-B96E-4444-BA92-AD688CD93372',
        NOL_REPORT: '56B2A7B2-1B57-4D0E-9CC4-B1F3BDDA83EF',
        NOL_ADJUSTMENT_DETAILS: '93F8EEF5-D576-4945-B897-B817039765E5',
        NOL_PROVISION: 'C3780720-05ED-4DDC-995E-C6C50BF529AF',
        NOL_REPORT_TEMPLATES: 'E320887B-773C-4B6A-B8FF-D2BACC55D1EB',
        //TMM - TRM
        TRM_DASHBOARD: '6C3BBB25-EFFD-4961-9F08-03A93AB99550',
        TRM_PDF_EXPORT: 'C84C2232-38C1-4D54-BDAB-62DAB9B5C03D',
        TRM_MODEL: 'D76288D4-1DC8-4855-AB4E-827B1737AC11',
        TRM_SPREDS_JS: '23B80EDC-7456-4F3A-8A1C-88417B79F3BB',
        TRM_SCENARIOS: 'B6708892-E4FC-4084-91DF-A4486CFBA633',
        TRM_CLIENT: '3E73FF91-5C25-4189-A89A-CA16024016EF',
        TRM_INPUT_SCREENS: 'B156D234-D5EB-4391-80E8-D843A697DA5A',
        //Apportionment
        SYSTEM_JX_RULESET: 'DE281B13-BA77-4889-87F8-DC09D48067BD',
        EXAGO_DESIGNER: 'B2677982-285D-43B9-BBCD-E423135D8AED',
        //AA
        EXTERNAL_USER: '70176f94-6648-4356-87c3-0de06cd4814d',
        CLIENT_SECURITY: 'ab56e8cf-98ee-45cc-a7b8-169277430085',
        GROUP: '128bf6b7-891f-4e03-83b9-16b95b958625',
        SERVICE_USER: '5049bc91-ad66-49de-87d4-415d52c7cd05',
        PERMISSION: '33c31d1f-e94a-4909-b16b-6b8e1c720138',
        REPORT: '027a8db7-baf4-44d8-ac18-960a20afb9a9',
        IDENTITY_SERVER: 'c6f04640-6395-4a9d-830f-aec655f8a7ea',
        ROLE: 'eea0384b-90ac-461a-b7e0-cc4f47705ffc',
        MODULE: '877d7306-84dc-4929-aaa4-e6efcba1b07b',
        PROVIDER: '32489695-7679-4cae-aea9-ec7d844e5da9',
        USER: '2b681219-5ffa-421e-ac32-fc95ad2b3de4',
        //DTI6x
        SUPPORT: '1626A36C-6855-4D56-A8B7-171ED87AA417',
        MY_INSIGHT: '48E369BC-9B0E-4B05-BC0E-5036CF1753FB',
        //TMM
        TMM_PROJECTS: '3593B242-BD0E-44B5-855D-21E0EF0D860C',
        TMM_ADMIN: '8EAA01D6-B356-49EB-91FA-69EA45E3FEFA',
        TMM_MODELS: 'AE23ACD4-F009-4305-841B-B7B5AEA2582E',
        UI_COMPONENT: 'da988ea4-9c37-4378-a9ef-afd4efeef0e9'
    };

    /* Securable set types enum object which will never change*/

    self.SECURABLE_TYPE = {
        SDS_ENTITY: '53e7b8e2-6d90-42e8-8a42-2279141b33c6',
        SDS_STATE: 'C4508751-042B-4284-B6A8-3D5242054ED0',
        ENTITY: '6f466fa6-b227-49da-830c-4f3125065596',
        PROCESS: 'ccb208bf-002c-40c5-a052-6fe7b8ae7d78',
        GLOBAL_CLIENT: '01c3c7de-2856-4665-90bc-a614caf335cd',
        SUB_JURISDICTION: '62479708-d190-47db-93f0-ab5d28dbeb8d',
        COUNTRY: '9e497da8-58f7-4564-be4b-bc072bbb314d',
        LOCAL_CLIENT: 'c5831702-15ed-483d-8253-c890e3f97dae',
        CITY: 'CA202E47-A742-478E-80A0-E8526AC0E4FC',
        SDS_CLIENT: '062d239d-6edf-447e-8580-e87e27cf028c',
        SDS_CITY: 'aab87d8a-d06c-4264-a18d-f2d2e0fd7c41',
        LATAD_TILE: '8BC20CC8-0717-4DD7-885A-5185BF55B0F3',
        LATAD_DASHBOARD_TYPE: '8BC20CC8-B46E-451C-A176-5185BF55B0F3',
        TAD_TILE: 'DF36B32D-0717-4DD7-885A-FC7A640340B4',
        TAD_DASHBOARD_TYPE: 'DF36B32D-B46E-451C-A176-FC7A640340B4',
        TMM_PROJECTS: '3593B242-BD0E-44B5-855D-21E0EF0D860C',
        TMM_MODELS: 'AE23ACD4-F009-4305-841B-B7B5AEA2582E',
        USER: '2b681219-5ffa-421e-ac32-fc95ad2b3de4',
        ROLE: 'eea0384b-90ac-461a-b7e0-cc4f47705ffc',
        GROUP: '128bf6b7-891f-4e03-83b9-16b95b958625',
        PERMISSION: '33c31d1f-e94a-4909-b16b-6b8e1c720138',
        MODULE: '877d7306-84dc-4929-aaa4-e6efcba1b07b',
        IDENTITY_SERVER: 'c6f04640-6395-4a9d-830f-aec655f8a7ea',
        CLIENT_SECURITY: 'ab56e8cf-98ee-45cc-a7b8-169277430085',
        SERVICE_USER: '5049bc91-ad66-49de-87d4-415d52c7cd05',
        EXTERNAL_USER: '70176f94-6648-4356-87c3-0de06cd4814d',
        UI_COMPONENT: 'da988ea4-9c37-4378-a9ef-afd4efeef0e9',
        ANALYZER_ENTITY: '0434e606-9faa-40f5-ae71-9ab38ea05b26',
        TRANSFORMATION: '3fe5dc8e-56ee-4c34-afc6-a3063d854633',
        PLATFORM: 'd3a1374d-47d9-4c53-9744-635f781cc331',
        TRANSFORMATION_RESULT: '0c31127b-f9d4-4d12-abb8-9ab983708d79'
    };


    self.UI_COMPONENT = {};

    self.PERMISSION_SET = {};


    /**
     * @function addPermissionSets
     * @description extends tipSecurity.PERMISSION_SET enumerable object with module created permission sets for easier reference in development
     * @member tip.portal.security
     * @param {String} permissionSets - enumerable object of custom permission sets
     * {
        ROLE1: [{
            action: tipSecurityProvider.ACTION.READ,
            resourceType: tipSecurityProvider.RESOURCE_TYPE.ENTITY
        }, {
            action: tipSecurityProvider.ACTION.DELETE,
            resourceType: tipSecurityProvider.RESOURCE_TYPE.ENTITY
        }],
        ROLE2: [{
            action: tipSecurityProvider.ACTION.MANAGE,
            resourceType: tipSecurityProvider.RESOURCE_TYPE.ENTITY
        }, {
            action: tipSecurityProvider.ACTION.CREATE,
            resourceType: tipSecurityProvider.RESOURCE_TYPE.ENTITY
        }],
       }
     */

    self.addPermissionSets = function (permissionSets) {
        var permissionSet = {};
        for (var key in permissionSets) {
            permissionSet[key] = typeof permissionSets[key] === 'string' ? permissionSets[key].toLowerCase() : permissionSets[key];
            //permissionSet[key] = permissionSets[key];
            _.assign(self.PERMISSION_SET, permissionSet);
        }
    };

    /**
     * @function addResourceTypes
     * @description extends tipSecurity.RESOURCE_TYPE enumerable object with custom resource types
     * @member tip.portal.security
     * @param {String} resources - enumerable object of custom resource types
     * {
        USER: '2b681219-5ffa-421e-ac32-fc95ad2b3de4',
        ROLE: 'eea0384b-90ac-461a-b7e0-cc4f47705ffc',
       }
     */

    self.addResourceTypes = function (resources) {
        var resource = {};
        for (var key in resources) {
            resource[key] = typeof resources[key] === 'string' ? resources[key].toLowerCase() : resources[key];
            _.assign(self.RESOURCE_TYPE, resource);
        }
    };

    /**
     * @function addSecurableTypes
     * @description extends tipSecurity.SECURABLE_TYPE enumerable object with custom securable types
     * @member tip.portal.security
     * @param {String} securables - enumerable object of custom securable types
     * {
        USER: '2b681219-5ffa-421e-ac32-fc95ad2b3de4',
        ROLE: 'eea0384b-90ac-461a-b7e0-cc4f47705ffc',
       }
     */

    self.addSecurableTypes = function (securables) {
        var securable = {};
        for (var key in securables) {
            securable[key] = typeof securables[key] === 'string' ? securables[key].toLowerCase() : securables[key];
            _.assign(self.SECURABLE_TYPE, securable);
        }
    };


    /**
     * @function addUIComponents
     * @description registers ui components into tipSecurity.UI_COMPONENT enumerable object
     * @member tip.portal.security
     * @param {String} components - enumerable object of ui components
     * {
        DASHBOARD1: '2b681219-5ffa-421e-ac32-fc95ad2b3de5',
        DASHBOARD2: 'eea0384b-90ac-461a-b7e0-cc4f47705ffa',
       }
     */

    self.addUIComponents = function (components) {
        var component = {};
        for (var key in components) {
            component[key] = typeof components[key] === 'string' ? components[key].toLowerCase() : components[key];
            _.assign(self.UI_COMPONENT, component);
        }
    };

    self.$get = [
        function () {
            var service = {
                ACTION: self.ACTION,

                RESOURCE_TYPE: self.RESOURCE_TYPE,

                SECURABLE_TYPE: self.SECURABLE_TYPE,

                UI_COMPONENT: self.UI_COMPONENT,

                PERMISSION_SET: self.PERMISSION_SET,
                /**
                 * @function loadPermissions
                 * @description loads authStatements after /authorization call and creates permissions list
                 * @member tip.portal.security
                 * @param {String} _authStatements_ - list of authorization statements retrieved from /authorization call
                 */

                loadPermissions: function (_authStatements_) {
                    AUTH_STATEMENTS = _authStatements_;
                    PERMISSIONS = _.map(AUTH_STATEMENTS, getPermissions);

                    function getPermissions(_authStatement_) {
                        return {
                            action: getAction(_authStatement_),
                            resourceType: _authStatement_.resourceTypeId && typeof _authStatement_.resourceTypeId === 'string' ? _authStatement_.resourceTypeId.toLowerCase() : null,
                            securableSetType: _authStatement_.securableSetType && typeof _authStatement_.securableSetType === 'string' ? _authStatement_.securableSetType.toLowerCase() : null,
                            securableSet: _authStatement_.securableSet !== null ? _authStatement_.securableSet.toLowerCase().match(/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}/gi) : null
                        };

                        function getAction(authStatement) {
                            var isStringAuthStatement = authStatement.actionId && typeof authStatement.actionId === 'string';
                            var action = isStringAuthStatement ? authStatement.actionId.toLowerCase() : null;
                            return action;
                        }
                    }
                },

                /**
                 * @function setFullAccess
                 * @description sets user flag FULL_ACESS which means that user is ADMIN
                 * @member tip.portal.security
                 * @param {Boolean} flag - flag which indicates is user is ADMIN
                 */
                setFullAccess: function (flag) {
                    FULL_ACCESS = flag;
                },

                /**
                 * @function checkPermissions
                 * @description checks user permissions for provided action ID and resource type ID
                 * @member tip.portal.security
                 * @param {String} actionID - Action ID
                 * @param {String} recourceTypeId - Resource type ID
                 * @param {String} securableSetTypeId - Securable set type ID
                 * @param {Array}  securableSet - Array of securable item  ID's
                 * @return {boolean}
                 */

                hasPermissions: function (actionID, recourceTypeId, securableSetTypeId, securableSet) {

                    actionID = actionID ? actionID.toLowerCase() : null;
                    recourceTypeId = recourceTypeId ? recourceTypeId.toLowerCase() : null;
                    securableSetTypeId = securableSetTypeId ? securableSetTypeId.toLowerCase() : null;
                    securableSet = securableSet ? _.map(securableSet, function (set) {
                        return set.toLowerCase();
                    }) : null;

                    if (FULL_ACCESS === false) {
                        if (securableSetTypeId && securableSet) {
                            return !!_.find(PERMISSIONS, {
                                action: actionID,
                                resourceType: recourceTypeId,
                                securableSetType: securableSetTypeId,
                                securableSet: securableSet
                            });
                        }
                        return !!_.find(PERMISSIONS, {
                            action: actionID,
                            resourceType: recourceTypeId
                        });
                    }
                    return true;

                },

                /**
                 * @function checkPermissions
                 * @description checks user permissions for provided permission object
                 * @member tip.portal.security
                 * @param {Object} permissions - permissions object
                 * @return {boolean}
                 */

                checkPermissions: function (permissions) {

                    function MapAndReduce(item) {
                        if (item.hasOwnProperty('operator')) {
                            if (!item.hasOwnProperty('permissions')) {
                                return false;
                            }
                            return _.reduce(_.map(item.permissions, MapAndReduce),
                                {
                                    'and': function (a, b) {
                                        return a && b;
                                    }, 'or': function (a, b) {
                                    return a || b;
                                }
                                }[item.operator],
                                {'and': true, 'or': false}[item.operator]
                            );
                        }
                        if (item.securableSet && item.securableType) {
                            return service.hasPermissions(item.action, item.resourceType, item.securableType, item.securableSet);
                        }
                        return service.hasPermissions(item.action, item.resourceType, null, null);
                    }

                    if (angular.isDefined(permissions) && permissions.permissions === 'FULL_ACCESS') {
                        return FULL_ACCESS;
                    } else if (angular.isDefined(permissions) && angular.isArray(permissions)) {
                        return _.reduce(_.map(permissions, function (descriptor) {
                            return service.hasPermissions(descriptor.action, descriptor.resourceType, descriptor.securableType, descriptor.securableSet);
                        }), function (a, b) {
                            return a && b;
                        }, true);

                    } else if (angular.isDefined(permissions) && angular.isObject(permissions) && !permissions.hasOwnProperty('operator')) {
                        return service.hasPermissions(permissions.action, permissions.resourceType, permissions.securableType, permissions.securableSet);
                    } else if (angular.isDefined(permissions) && angular.isObject(permissions) && permissions.hasOwnProperty('operator')) {
                        return MapAndReduce(permissions);
                    } else if (typeof permissions === 'boolean') {
                        return permissions;
                    }
                    return true;
                },

                /**
                 * @function getUIComponentsList
                 * @description gets UI Components list for manage restrictions screen
                 * @member tip.portal.security
                 * @return [{Object}] - UI_COMPONENT Object list
                 */

                getUIComponentsList: function () {
                    var components = [];
                    for (var key in self.UI_COMPONENT) {
                        components.push({
                            _$title: key,
                            Id: self.UI_COMPONENT[key],
                            entityType: self.SECURABLE_TYPE.UI_COMPONENT,
                            entityTypeName: 'UI Component'
                        });
                    }
                    return components;
                },

                /**
                 * @function getUIComponentById
                 * @description gets UI Component by ID
                 * @member tip.portal.security
                 * @return {Object} - UI_COMPONENT
                 */

                getUIComponentById: function (_id_) {
                    for (var key in self.UI_COMPONENT) {
                        if (self.UI_COMPONENT[key] === _id_) {
                            return {
                                _$title: key,
                                Id: self.UI_COMPONENT[key],
                                entityType: self.SECURABLE_TYPE.UI_COMPONENT,
                                entityTypeName: 'UI Component'
                            };
                        }
                    }
                    return {};
                }

            };
            return service;
        }
    ];

}])
    .config(function (tipSecurityProvider) {

        /* The place to add permission sets for Portal SPA container */
        tipSecurityProvider.addPermissionSets({
            ADMIN_SCREENS: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.SDS_CLIENT
                    }, {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.GLOBAL_CLIENT
                    }, {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.LOCAL_CLIENT
                    }, {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.ENTITY
                    }, {
                        action: tipSecurityProvider.ACTION.DELETE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.ENTITY
                    }, {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.SDS_ENTITY
                    }, {
                        action: tipSecurityProvider.ACTION.DELETE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.SDS_ENTITY
                    }, {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.GROUP
                    }, {
                        action: tipSecurityProvider.ACTION.MANAGE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.GROUP
                    }, {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.ROLE
                    }, {
                        action: tipSecurityProvider.ACTION.MANAGE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.ROLE
                    }, {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.USER
                    }, {
                        action: tipSecurityProvider.ACTION.MANAGE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.USER
                    }, {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.EXTERNAL_USER
                    }, {
                        action: tipSecurityProvider.ACTION.MANAGE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.EXTERNAL_USER
                    }, {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.REPORT
                    }, {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.COUNTRY
                    }, {
                        action: tipSecurityProvider.ACTION.CREATE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.COUNTRY
                    }, {
                        action: tipSecurityProvider.ACTION.UPDATE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.COUNTRY
                    }, {
                        action: tipSecurityProvider.ACTION.DELETE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.COUNTRY
                    }, {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.PROCESS
                    }, {
                        action: tipSecurityProvider.ACTION.CREATE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.PROCESS
                    }, {
                        action: tipSecurityProvider.ACTION.UPDATE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.PROCESS
                    }, {
                        action: tipSecurityProvider.ACTION.DELETE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.PROCESS
                    }
                ]
            },
            USER_MANAGEMENT: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.EXTERNAL_USER
                    }, {
                        action: tipSecurityProvider.ACTION.MANAGE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.EXTERNAL_USER
                    }, {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.USER
                    }, {
                        action: tipSecurityProvider.ACTION.MANAGE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.USER
                    }
                ]
            },
            USER_MANAGEMENT_L2: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.EXTERNAL_USER
                    }, {
                        action: tipSecurityProvider.ACTION.MANAGE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.EXTERNAL_USER
                    }, {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.USER
                    }, {
                        action: tipSecurityProvider.ACTION.MANAGE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.USER
                    }, {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.REPORT
                    }
                ]
            },
            DELOITTE_USERS: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.USER
                    }, {
                        action: tipSecurityProvider.ACTION.MANAGE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.USER
                    }
                ]
            },
            NON_DELOITTE_USERS: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.USER
                    }, {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.EXTERNAL_USER
                    }, {
                        action: tipSecurityProvider.ACTION.MANAGE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.USER
                    }, {
                        action: tipSecurityProvider.ACTION.MANAGE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.EXTERNAL_USER
                    }
                ]
            },
            MANAGE_NON_DELOITTE_USER: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.MANAGE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.USER
                    }, {
                        action: tipSecurityProvider.ACTION.MANAGE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.EXTERNAL_USER
                    }
                ]
            },
            GROUP_MANAGEMENT: {
                operator: 'and',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.MODULE
                    }, {
                        operator: 'or',
                        permissions: [
                            {
                                action: tipSecurityProvider.ACTION.READ,
                                resourceType: tipSecurityProvider.RESOURCE_TYPE.GROUP
                            }, {
                                action: tipSecurityProvider.ACTION.MANAGE,
                                resourceType: tipSecurityProvider.RESOURCE_TYPE.GROUP
                            }
                        ]
                    }
                ]

            },
            ROLE_MANAGEMENT: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.ROLE
                    }, {
                        action: tipSecurityProvider.ACTION.MANAGE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.ROLE
                    }
                ]

            },
            CLIENT_MANAGEMENT: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.SDS_CLIENT
                    }, {
                        action: tipSecurityProvider.ACTION.CREATE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.SDS_CLIENT
                    }, {
                        action: tipSecurityProvider.ACTION.DELETE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.SDS_CLIENT
                    }, {
                        action: tipSecurityProvider.ACTION.UPDATE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.SDS_CLIENT
                    }
                ]
            },
            ENTITY_MANAGEMENT: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.SDS_ENTITY
                    }, {
                        action: tipSecurityProvider.ACTION.CREATE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.SDS_ENTITY
                    }, {
                        action: tipSecurityProvider.ACTION.DELETE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.SDS_ENTITY
                    }, {
                        action: tipSecurityProvider.ACTION.UPDATE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.SDS_ENTITY
                    }
                ]
            },
            READ_ADMIN_REPORT: {
                operator: 'and',
                permissions: [{
                    action: tipSecurityProvider.ACTION.READ,
                    resourceType: tipSecurityProvider.RESOURCE_TYPE.REPORT
                }]
            },
            ROLE_MANAGEMENT_ADD_ROLE_BUTTON: {
                operator: 'and',
                permissions: [{
                    action: tipSecurityProvider.ACTION.READ,
                    resourceType: tipSecurityProvider.RESOURCE_TYPE.MODULE
                }, {
                    action: tipSecurityProvider.ACTION.READ,
                    resourceType: tipSecurityProvider.RESOURCE_TYPE.PERMISSION
                }, {
                    action: tipSecurityProvider.ACTION.READ,
                    resourceType: tipSecurityProvider.RESOURCE_TYPE.GLOBAL_CLIENT
                }, {
                    action: tipSecurityProvider.ACTION.READ,
                    resourceType: tipSecurityProvider.RESOURCE_TYPE.LOCAL_CLIENT
                }, {
                    action: tipSecurityProvider.ACTION.READ,
                    resourceType: tipSecurityProvider.RESOURCE_TYPE.SDS_ENTITY
                }, {
                    action: tipSecurityProvider.ACTION.READ,
                    resourceType: tipSecurityProvider.RESOURCE_TYPE.COUNTRY
                }, {
                    action: tipSecurityProvider.ACTION.MANAGE,
                    resourceType: tipSecurityProvider.RESOURCE_TYPE.GROUP
                }, {
                    action: tipSecurityProvider.ACTION.MANAGE,
                    resourceType: tipSecurityProvider.RESOURCE_TYPE.ROLE
                }, {
                    operator: 'or',
                    permissions: [{
                        action: tipSecurityProvider.ACTION.MANAGE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.USER
                    }, {
                        action: tipSecurityProvider.ACTION.MANAGE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.EXTERNAL_USER
                    }]
                }]
            },
            TIP_ADMIN: {
                permissions: 'FULL_ACCESS'
            },
            COUNTRY_MANAGEMENT: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.COUNTRY
                    }, {
                        action: tipSecurityProvider.ACTION.CREATE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.COUNTRY
                    }, {
                        action: tipSecurityProvider.ACTION.UPDATE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.COUNTRY
                    }, {
                        action: tipSecurityProvider.ACTION.DELETE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.COUNTRY
                    }
                ]
            },
            MDM_PROCESS_MANAGEMENT: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.PROCESS
                    }, {
                        action: tipSecurityProvider.ACTION.CREATE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.PROCESS
                    }, {
                        action: tipSecurityProvider.ACTION.UPDATE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.PROCESS
                    }, {
                        action: tipSecurityProvider.ACTION.DELETE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.PROCESS
                    }
                ]
            }
        });

        tipSecurityProvider.addPermissionSets({
            CLIENT_ENTITY_MANAGEMENT: {
                operator: 'or',
                permissions: [
                    tipSecurityProvider.PERMISSION_SET.CLIENT_MANAGEMENT,
                    tipSecurityProvider.PERMISSION_SET.ENTITY_MANAGEMENT
                ]
            },
            // AC02 in PBI 93691: [A&A] Simplify approval flow for NDU creation (Frontend)
            APPROVE_EXTERNAL_USER: {
                operator: 'and',
                permissions: [
                    tipSecurityProvider.PERMISSION_SET.USER_MANAGEMENT,
                    {
                        action: tipSecurityProvider.ACTION.VALIDATE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.USER
                    }
                ]
            },
            // PBI96739 - Add Role button && Role name Link
            MANAGE_ROLE: {
                operator: 'and',
                permissions: [
                    tipSecurityProvider.PERMISSION_SET.GROUP_MANAGEMENT,
                    tipSecurityProvider.PERMISSION_SET.USER_MANAGEMENT,
                    {
                        action: tipSecurityProvider.ACTION.MANAGE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.ROLE
                    }, {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.MODULE
                    }, {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.PERMISSION
                    }, {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.GLOBAL_CLIENT
                    }, {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.LOCAL_CLIENT
                    }, {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.SDS_CLIENT
                    }, {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.COUNTRY
                    }
                ]
            },
            READ_PROVIDER: {
                operator: 'or',
                permissions: [{
                    action: tipSecurityProvider.ACTION.READ,
                    resourceType: tipSecurityProvider.RESOURCE_TYPE.PROVIDER
                }, {
                    action: tipSecurityProvider.ACTION.MANAGE,
                    resourceType: tipSecurityProvider.RESOURCE_TYPE.PROVIDER
                }]
            },
            MDM_L2: {
                operator: 'or',
                permissions: [
                    tipSecurityProvider.PERMISSION_SET.COUNTRY_MANAGEMENT,
                    tipSecurityProvider.PERMISSION_SET.MDM_PROCESS_MANAGEMENT,
                    {
                        action: tipSecurityProvider.ACTION.DELETE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.ENTITY
                    }, {
                        action: tipSecurityProvider.ACTION.DELETE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.LOCAL_CLIENT
                    }, {
                        action: tipSecurityProvider.ACTION.DELETE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.GLOBAL_CLIENT
                    }
                ]
            },
            MDM_LOCAL_CLIENT_READ: {
                operator: 'or',
                permissions: [{
                    action: tipSecurityProvider.ACTION.DELETE,
                    resourceType: tipSecurityProvider.RESOURCE_TYPE.LOCAL_CLIENT
                }, {
                    operator: 'and',
                    permissions: [
                        {
                            operator: 'or',
                            permissions: [
                                {
                                    action: tipSecurityProvider.ACTION.READ,
                                    resourceType: tipSecurityProvider.RESOURCE_TYPE.LOCAL_CLIENT
                                }, {
                                    action: tipSecurityProvider.ACTION.CREATE,
                                    resourceType: tipSecurityProvider.RESOURCE_TYPE.LOCAL_CLIENT
                                }, {
                                    action: tipSecurityProvider.ACTION.UPDATE,
                                    resourceType: tipSecurityProvider.RESOURCE_TYPE.LOCAL_CLIENT
                                }
                            ]
                        },
                        tipSecurityProvider.PERMISSION_SET.COUNTRY_MANAGEMENT
                    ]
                }]
            },
            MDM_GLOBAL_CLIENT_READ: {
                operator: 'or',
                permissions: [{
                    action: tipSecurityProvider.ACTION.DELETE,
                    resourceType: tipSecurityProvider.RESOURCE_TYPE.GLOBAL_CLIENT
                }, {
                    operator: 'and',
                    permissions: [
                        {
                            operator: 'or',
                            permissions: [
                                {
                                    action: tipSecurityProvider.ACTION.READ,
                                    resourceType: tipSecurityProvider.RESOURCE_TYPE.GLOBAL_CLIENT
                                }, {
                                    action: tipSecurityProvider.ACTION.CREATE,
                                    resourceType: tipSecurityProvider.RESOURCE_TYPE.GLOBAL_CLIENT
                                }, {
                                    action: tipSecurityProvider.ACTION.UPDATE,
                                    resourceType: tipSecurityProvider.RESOURCE_TYPE.GLOBAL_CLIENT
                                }
                            ]
                        },
                        tipSecurityProvider.PERMISSION_SET.COUNTRY_MANAGEMENT
                    ]
                }]
            },
            MDM_ENTITY_READ: {
                operator: 'or',
                permissions: [{
                    action: tipSecurityProvider.ACTION.DELETE,
                    resourceType: tipSecurityProvider.RESOURCE_TYPE.ENTITY
                }, {
                    operator: 'and',
                    permissions: [
                        {
                            operator: 'or',
                            permissions: [
                                {
                                    action: tipSecurityProvider.ACTION.READ,
                                    resourceType: tipSecurityProvider.RESOURCE_TYPE.ENTITY
                                }, {
                                    action: tipSecurityProvider.ACTION.CREATE,
                                    resourceType: tipSecurityProvider.RESOURCE_TYPE.ENTITY
                                }, {
                                    action: tipSecurityProvider.ACTION.UPDATE,
                                    resourceType: tipSecurityProvider.RESOURCE_TYPE.ENTITY
                                }
                            ]
                        },
                        tipSecurityProvider.PERMISSION_SET.COUNTRY_MANAGEMENT
                    ]
                }]
            },
            MANAGE_GROUP: {
                operator: 'and',
                permissions: [{
                    action: tipSecurityProvider.ACTION.MANAGE,
                    resourceType: tipSecurityProvider.RESOURCE_TYPE.GROUP
                }]
            },
            CREATE_ROLE: {
                operator: 'and',
                permissions: [{
                    action: tipSecurityProvider.ACTION.MANAGE,
                    resourceType: tipSecurityProvider.RESOURCE_TYPE.ROLE
                }]
            },
            READ_GROUP: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.GROUP
                    }, {
                        action: tipSecurityProvider.ACTION.MANAGE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.GROUP
                    }
                ]
            },
            READ_ROLE: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.ROLE
                    }, {
                        action: tipSecurityProvider.ACTION.MANAGE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.ROLE
                    }
                ]
            },
            READ_MODULE: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.MODULE
                    }
                ]
            },
            READ_PERMISSION: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.PERMISSION
                    }, {
                        action: tipSecurityProvider.ACTION.MANAGE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.PERMISSION
                    }
                ]
            },
            CONFIGURE_IDENTITY_SERVER: {
                operator: 'and',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.CONFIGURE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.IDENTITY_SERVER
                    }
                ]
            },
            CRUD_GLOBAL_CLIENT: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.CREATE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.GLOBAL_CLIENT
                    },
                    {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.GLOBAL_CLIENT
                    },
                    {
                        action: tipSecurityProvider.ACTION.UPDATE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.GLOBAL_CLIENT
                    },
                    {
                        action: tipSecurityProvider.ACTION.DELETE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.GLOBAL_CLIENT
                    }
                ]
            },
            CRUD_LOCAL_CLIENT: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.CREATE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.LOCAL_CLIENT
                    },
                    {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.LOCAL_CLIENT
                    },
                    {
                        action: tipSecurityProvider.ACTION.UPDATE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.LOCAL_CLIENT
                    },
                    {
                        action: tipSecurityProvider.ACTION.DELETE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.LOCAL_CLIENT
                    }
                ]
            },
            READ_SDS_CLIENT: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.SDS_CLIENT
                    }
                ]
            },
            // BE name is Create Pursuit Client
            CREATE_SDS_CLIENT: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.CREATE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.SDS_CLIENT
                    }
                ]
            },
            // BE name is Update Pursuit Client
            UPDATE_SDS_CLIENT: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.UPDATE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.SDS_CLIENT
                    }
                ]
            },
            // BE name is Delete Pursuit Client
            DELETE_SDS_CLIENT: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.DELETE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.SDS_CLIENT
                    }
                ]
            },
            READ_SERVICE_USER: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.READ,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.SERVICE_USER
                    }
                ]
            },
            MANAGE_SERVICE_USER: {
                operator: 'or',
                permissions: [
                    {
                        action: tipSecurityProvider.ACTION.MANAGE,
                        resourceType: tipSecurityProvider.RESOURCE_TYPE.SERVICE_USER
                    }
                ]
            }            
        });
    });
