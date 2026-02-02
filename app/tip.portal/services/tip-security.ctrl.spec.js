describe('TipSecurityService:', function () {

    var tipSecurity;
    var authStatements = [
        {
            "roleId": "41ae78c2-aaa9-4a81-ae20-ca10c4e3f7fd",
            "roleModuleId": "c9a71a7e-d8c0-e3bf-9da4-d121fc22d799",
            "actionId": "071babdc-c5ef-402b-be83-7cf4a5c64dff",
            "resourceTypeId": "877d7306-84dc-4929-aaa4-e6efcba1b07b",
            "moduleId": "98e052a4-b764-4229-8d5c-d0e9f08e4fb3",
            "contextId": "c9a71a7e-d8c0-e3bf-9da4-d121fc22d799",
            "securableSet": null,
            "securableSetType": null,
            "roleName": "test",
            "actionName": "Read",
            "resourceTypeName": "Module",
            "moduleName": "AA",
            "contextName": "Portal"
        }, // Read - Module
        {
            "roleId": "41ae78c2-aaa9-4a81-ae20-ca10c4e3f7fd",
            "roleModuleId": "c9a71a7e-d8c0-e3bf-9da4-d121fc22d799",
            "actionId": "9b948e07-2407-4493-b70a-929ed922f11e",
            "resourceTypeId": "128bf6b7-891f-4e03-83b9-16b95b958625",
            "moduleId": "98e052a4-b764-4229-8d5c-d0e9f08e4fb3",
            "contextId": "c9a71a7e-d8c0-e3bf-9da4-d121fc22d799",
            "securableSet": null,
            "securableSetType": null,
            "roleName": "test",
            "actionName": "Manage",
            "resourceTypeName": "Group",
            "moduleName": "AA",
            "contextName": "Portal"
        }, // Manage - Group
        {
            "roleId": "41ae78c2-aaa9-4a81-ae20-ca10c4e3f7fd",
            "roleModuleId": "c9a71a7e-d8c0-e3bf-9da4-d121fc22d799",
            "actionId": "98d6d14c-a5b5-4a1c-a6c8-1699c91b065f",
            "resourceTypeId": "128bf6b7-891f-4e03-83b9-16b95b958625",
            "moduleId": "98e052a4-b764-4229-8d5c-d0e9f08e4fb3",
            "contextId": "c9a71a7e-d8c0-e3bf-9da4-d121fc22d799",
            "securableSet": null,
            "securableSetType": null,
            "roleName": "test",
            "actionName": "Create",
            "resourceTypeName": "Group",
            "moduleName": "AA",
            "contextName": "Portal"
        }, // Create - Group
        {
            "roleId": "41ae78c2-aaa9-4a81-ae20-ca10c4e3f7fd",
            "roleModuleId": "c9a71a7e-d8c0-e3bf-9da4-d121fc22d799",
            "actionId": "81c52a5c-374f-46a9-980c-2b76148265c0",
            "resourceTypeId": "128bf6b7-891f-4e03-83b9-16b95b958625",
            "moduleId": "98e052a4-b764-4229-8d5c-d0e9f08e4fb3",
            "contextId": "c9a71a7e-d8c0-e3bf-9da4-d121fc22d799",
            "securableSet": null,
            "securableSetType": null,
            "roleName": "test",
            "actionName": "Update",
            "resourceTypeName": "Group",
            "moduleName": "AA",
            "contextName": "Portal"
        }, // Update - Group
        {
            "roleId": "41ae78c2-aaa9-4a81-ae20-ca10c4e3f7fd",
            "roleModuleId": "c9a71a7e-d8c0-e3bf-9da4-d121fc22d799",
            "actionId": "b4b1da58-e5aa-40f6-a69f-4eed01e59535",
            "resourceTypeId": "128bf6b7-891f-4e03-83b9-16b95b958625",
            "moduleId": "98e052a4-b764-4229-8d5c-d0e9f08e4fb3",
            "contextId": "c9a71a7e-d8c0-e3bf-9da4-d121fc22d799",
            "securableSet": null,
            "securableSetType": null,
            "roleName": "test",
            "actionName": "Delete",
            "resourceTypeName": "Group",
            "moduleName": "AA",
            "contextName": "Portal"
        }, // Delete - Group
        {
            "roleId": "41ae78c2-aaa9-4a81-ae20-ca10c4e3f7fd",
            "roleModuleId": "c9a71a7e-d8c0-e3bf-9da4-d121fc22d799",
            "actionId": "071babdc-c5ef-402b-be83-7cf4a5c64dff",
            "resourceTypeId": "128bf6b7-891f-4e03-83b9-16b95b958625",
            "moduleId": "98e052a4-b764-4229-8d5c-d0e9f08e4fb3",
            "contextId": "c9a71a7e-d8c0-e3bf-9da4-d121fc22d799",
            "securableSet": null,
            "securableSetType": null,
            "roleName": "test",
            "actionName": "Read",
            "resourceTypeName": "Group",
            "moduleName": "AA",
            "contextName": "Portal"
        }, // Read - Group
        /*{
          "roleId": "6f35fa9d-7060-47e7-9393-ee25e44b333e",
          "roleModuleId": "c9a71a7e-d8c0-e3bf-9da4-d121fc22d799",
          "actionId": "071babdc-c5ef-402b-be83-7cf4a5c64dff",
          "resourceTypeId": "062d239d-6edf-447e-8580-e87e27cf028c",
          "moduleId": "04d86e73-d233-4497-a9f3-3e7d286b772e",
          "contextId": "c9a71a7e-d8c0-e3bf-9da4-d121fc22d799",
          "securableSet": null,
          "securableSetType": null,
          "roleName": "Read_all_clients",
          "actionName": "Read",
          "resourceTypeName": "Client",
          "moduleName": "SDS",
          "contextName": "Portal"
        },*/ // Read - Client
        {
            "roleId": "17c7f841-4532-45ac-a640-51ec01c599c7",
            "roleModuleId": "c9a71a7e-d8c0-e3bf-9da4-d121fc22d799",
            "actionId": "071babdc-c5ef-402b-be83-7cf4a5c64dff",
            "resourceTypeId": "062d239d-6edf-447e-8580-e87e27cf028c",
            "moduleId": "04d86e73-d233-4497-a9f3-3e7d286b772e",
            "contextId": "c9a71a7e-d8c0-e3bf-9da4-d121fc22d799",
            "securableSet": "(Id = Guid(\"465f2d48-151b-48bd-8ecd-695763149043\"))",
            "securableSetType": "062d239d-6edf-447e-8580-e87e27cf028c",
            "roleName": "Read_client_APPT DEV TEST",
            "actionName": "Read",
            "resourceTypeName": "Client",
            "moduleName": "SDS",
            "contextName": "Portal"
        }  // Read - Client[465f2d48-151b-48bd-8ecd-695763149043]
    ];

    beforeEach(module('tip.portal.security'));

    beforeEach(inject(function (_tipSecurity_) {
        tipSecurity = _tipSecurity_;
        tipSecurity.loadPermissions(authStatements);
    }));

    it('OR TEST POSITIVE', function () {

        var OR = {
            operator: 'or',
            permissions: [
                {
                    action: tipSecurity.ACTION.READ,
                    resourceType: tipSecurity.RESOURCE_TYPE.GROUP
                }, {
                    action: tipSecurity.ACTION.MANAGE,
                    resourceType: tipSecurity.RESOURCE_TYPE.GROUP
                }
            ]
        };
        expect(tipSecurity.checkPermissions(OR)).toBe(true);
    });

    it('OR TEST NEGATIVE', function () {

        var OR = {
            operator: 'or',
            permissions: [
                {
                    action: tipSecurity.ACTION.READ,
                    resourceType: tipSecurity.RESOURCE_TYPE.ROLE
                }, {
                    action: tipSecurity.ACTION.MANAGE,
                    resourceType: tipSecurity.RESOURCE_TYPE.ROLE
                }
            ]
        };
        expect(tipSecurity.checkPermissions(OR)).toBe(false);
    });

    it('AND TEST POSITIVE', function () {

        var AND = {
            operator: 'and',
            permissions: [
                {
                    action: tipSecurity.ACTION.READ,
                    resourceType: tipSecurity.RESOURCE_TYPE.GROUP
                }, {
                    action: tipSecurity.ACTION.MANAGE,
                    resourceType: tipSecurity.RESOURCE_TYPE.GROUP
                }
            ]
        };
        expect(tipSecurity.checkPermissions(AND)).toBe(true);
    });

    it('AND TEST NEGATIVE', function () {

        var AND = {
            operator: 'and',
            permissions: [
                {
                    action: tipSecurity.ACTION.MANAGE,
                    resourceType: tipSecurity.RESOURCE_TYPE.CLIENT
                }, {
                    action: tipSecurity.ACTION.MANAGE,
                    resourceType: tipSecurity.RESOURCE_TYPE.GROUP
                }
            ]
        };
        expect(tipSecurity.checkPermissions(AND)).toBe(false);
    });

    it('OR_AND TEST POSITIVE', function () {

        var OR_AND = {
            operator: 'or',
            permissions: [
                {
                    action: tipSecurity.ACTION.MANAGE,
                    resourceType: tipSecurity.RESOURCE_TYPE.GROUP
                },
                {
                    operator: 'and',
                    permissions: [
                        {
                            action: tipSecurity.ACTION.READ,
                            resourceType: tipSecurity.RESOURCE_TYPE.GROUP
                        },{
                            action: tipSecurity.ACTION.UPDATE,
                            resourceType: tipSecurity.RESOURCE_TYPE.GROUP
                        }
                    ]
                }
            ]
        };
        expect(tipSecurity.checkPermissions(OR_AND)).toBe(true);
    });

    it('OR_AND TEST NEGATIVE', function () {

        var OR_AND = {
            operator: 'or',
            permissions: [
                {
                    action: tipSecurity.ACTION.MANAGE,
                    resourceType: tipSecurity.RESOURCE_TYPE.CLIENT
                },
                {
                    operator: 'and',
                    permissions: [
                        {
                            action: tipSecurity.ACTION.READ,
                            resourceType: tipSecurity.RESOURCE_TYPE.CLIENT
                        },{
                            action: tipSecurity.ACTION.UPDATE,
                            resourceType: tipSecurity.RESOURCE_TYPE.CLIENT
                        }
                    ]
                }
            ]
        };
        expect(tipSecurity.checkPermissions(OR_AND)).toBe(false);
    });

    it('AND_OR TEST POSITIVE', function () {

        var AND_OR = {
            operator: 'and',
            permissions: [
                {
                    action: tipSecurity.ACTION.MANAGE,
                    resourceType: tipSecurity.RESOURCE_TYPE.GROUP
                },
                {
                    operator: 'or',
                    permissions: [
                        {
                            action: tipSecurity.ACTION.READ,
                            resourceType: tipSecurity.RESOURCE_TYPE.CLIENT
                        },{
                            action: tipSecurity.ACTION.UPDATE,
                            resourceType: tipSecurity.RESOURCE_TYPE.CLIENT
                        }
                    ]
                }
            ]
        };
        expect(tipSecurity.checkPermissions(AND_OR)).toBe(true);
    });

    it('AND_OR TEST NEGATIVE', function () {

        var AND_OR = {
            operator: 'and',
            permissions: [
                {
                    action: tipSecurity.ACTION.MANAGE,
                    resourceType: tipSecurity.RESOURCE_TYPE.CLIENT
                },
                {
                    operator: 'or',
                    permissions: [
                        {
                            action: tipSecurity.ACTION.READ,
                            resourceType: tipSecurity.RESOURCE_TYPE.GROUP
                        },{
                            action: tipSecurity.ACTION.UPDATE,
                            resourceType: tipSecurity.RESOURCE_TYPE.GROUP
                        }
                    ]
                }
            ]
        };
        expect(tipSecurity.checkPermissions(AND_OR)).toBe(false);
    });

    it('OR WITH SECURABLE SET TEST POSITIVE', function () {

        var OR = {
            operator: 'or',
            permissions: [
                {
                    action: tipSecurity.ACTION.READ,
                    resourceType: tipSecurity.RESOURCE_TYPE.CLIENT
                },{
                    action: tipSecurity.ACTION.READ,
                    resourceType: tipSecurity.RESOURCE_TYPE.CLIENT,
                    securableType: tipSecurity.RESOURCE_TYPE.CLIENT,
                    securableSet: ['465f2d48-151b-48bd-8ecd-695763149043']
                }
            ]
        };
        expect(tipSecurity.checkPermissions(OR)).toBe(true);
    });

    it('OR WITH SECURABLE SET TEST NEGATIVE', function () {

        var OR = {
            operator: 'or',
            permissions: [
                {
                    action: tipSecurity.ACTION.MANAGE,
                    resourceType: tipSecurity.RESOURCE_TYPE.CLIENT
                },{
                    action: tipSecurity.ACTION.READ,
                    resourceType: tipSecurity.RESOURCE_TYPE.CLIENT,
                    securableType: tipSecurity.RESOURCE_TYPE.CLIENT,
                    securableSet: ['465f2d48-151b-48bd-8ecd-695763149044']
                }
            ]
        };
        expect(tipSecurity.checkPermissions(OR)).toBe(false);
    });

    it('SECURABLE SET TEST POSITIVE', function () {

        var OR = {
            operator: 'or',
            permissions: [
                {
                    action: tipSecurity.ACTION.READ,
                    resourceType: tipSecurity.RESOURCE_TYPE.CLIENT,
                    securableType: tipSecurity.RESOURCE_TYPE.CLIENT,
                    securableSet: ['465f2d48-151b-48bd-8ecd-695763149043']
                }
            ]
        };
        expect(tipSecurity.checkPermissions(OR)).toBe(true);
    });

    it('SECURABLE SET TEST NEGATIVE', function () {

        var OR = {
            operator: 'or',
            permissions: [
                {
                    action: tipSecurity.ACTION.READ,
                    resourceType: tipSecurity.RESOURCE_TYPE.CLIENT,
                    securableType: tipSecurity.RESOURCE_TYPE.CLIENT,
                    securableSet: ['465f2d48-151b-48bd-8ecd-695763149044']
                }
            ]
        };
        expect(tipSecurity.checkPermissions(OR)).toBe(false);
    });

    it('READ_CLIENT WITH SECURABLE LOOSE COMPARISON', function () {

        var READ_CLIENT = {
            operator: 'or',
            permissions: [
                {
                    action: tipSecurity.ACTION.READ,
                    resourceType: tipSecurity.RESOURCE_TYPE.CLIENT
                }
            ]
        };
        expect(tipSecurity.checkPermissions(READ_CLIENT)).toBe(true);
    });
    it('READ_CLIENT WITH SECURABLE STRICT COMPARISON', function () {

        var READ_CLIENT = {
            operator: 'or',
            permissions: [
                {
                    action: tipSecurity.ACTION.READ,
                    resourceType: tipSecurity.RESOURCE_TYPE.CLIENT,
                    securableType: null,
                    securableSet: null
                }
            ]
        };
        expect(tipSecurity.checkPermissions(READ_CLIENT)).toBe(true);
    });


});
