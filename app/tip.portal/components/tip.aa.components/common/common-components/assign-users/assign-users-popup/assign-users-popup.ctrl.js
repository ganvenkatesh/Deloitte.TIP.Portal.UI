(function () {
    'use strict';
    angular.module('tip.portal.components.aa.common-components').controller('tip.portal.components.aa.group.AssignUsersController', AssignUsersController);

    AssignUsersController.$inject = ['$scope', '$timeout', 'tip.portal.components.aa.end-point.end-point-service', 'tip.portal.components.aa.handler.errorService',
        'tip.portal.components.aa.event-emitter.eventEmitter', 'commonConfig'];

    function AssignUsersController($scope, $timeout, apiService, errorService, eventEmitter, commonConfig) {
        var modules;
        var A_NDU_U_E = false; // Obfuscation for vera code. A_NDU_U_E = available4NDUroleExists
        var initialSelectedUsers = {};

        $scope.modulesOptions = {};
        $scope.users4GroupIssue = {
            value: false,
            text: '',
            timeout: 5000
        };
        eventEmitter.on($scope, 'assign-users-popup:open', function () {
            initialSelectedUsers = {};
            var searchBar = $('.deloitte-user-popup form[name="searchForm"] input');
            searchBar.attr('placeholder', 'Please enter a keyword to search...');
            searchBar.val('');

            // Obfuscation and expanded code for vera code. A = available, NDU = non deloitte user, R = role, U = user, E = exist
            function check_A_NDU_U_E() {
                // var E = false;
                // if ($scope.assignedRoles) {
                //     E = !!$scope.assignedRoles.find(function (item) {
                //         return item.role.availableToExternalUsers === false;
                //     });
                // }
                // if (E) {
                //     return E;
                // } else {
                if ($scope.inheritedRoles) {
                    return !!$scope.inheritedRoles.find(function (item) {
                        return item.availableToExternalUsers === false;
                    });
                }
                // }
                // return E;
            }
            A_NDU_U_E = check_A_NDU_U_E();

            // available4NDUroleExists = $scope.assignedRoles && !!$scope.assignedRoles.find(function (item) {
            //     return item.role.availableToExternalUsers === false;
            // });
            //
            // available4NDUroleExists = available4NDUroleExists || ($scope.inheritedRoles && !!$scope.inheritedRoles.find(function (item) {
            //     return item.availableToExternalUsers === false;
            // }));

            $scope.selectedUserRows = {};
            $scope.usersGroupManagmentDataSource.data().forEach(function (usr) {
                $scope.selectedUserRows[usr.id] = usr;
            });
            initialSelectedUsers = angular.copy($scope.selectedUserRows);
            $scope.listUsersDataSource.filter({});
            $scope.addSelectedUsers();
        });

        $scope.addUsers = function () {
            var users = [];

            for (var user in $scope.selectedUserRows) {
                if ($scope.selectedUserRows[user].hasOwnProperty('firstName')) {
                    !$scope.selectedUserRows[user].modules && ($scope.selectedUserRows[user].modules = []);
                    users.push({
                        accountType: $scope.selectedUserRows[user].accountType,
                        email: $scope.selectedUserRows[user].email,
                        firstName: $scope.selectedUserRows[user].firstName,
                        id: $scope.selectedUserRows[user].id,
                        lastName: $scope.selectedUserRows[user].lastName,
                        uid: $scope.selectedUserRows[user].uid,
                        userStatus: $scope.selectedUserRows[user].userStatus,
                        userStatusDescription: $scope.selectedUserRows[user].userStatusDescription,
                        modules: $scope.selectedUserRows[user].modules,
                        modulesValue: $scope.selectedUserRows[user].modules.map(function (item) {
                            return item.id;
                        }).join(',')
                    });
                }
            }

            // $scope.updateUsersInGroup(users);

            for (var user in users) {
                if (!$scope.usersGroupManagmentDataSource.get(users[user].id)) {
                    $scope.usersGroupManagmentDataSource.add(users[user]);
                }
            }

            $scope.assignUsersClose({ addClicked: true });
        };


        $scope.selectedDataSource = new kendo.data.HierarchicalDataSource();
        $scope.addSelectedUsers = function () {
            $scope.selectedUserNames = [];
            for (var user in $scope.selectedUserRows) {
                $scope.selectedUserNames.push({
                    id: $scope.selectedUserRows[user].id,
                    text: $scope.selectedUserRows[user].firstName + " " + $scope.selectedUserRows[user].lastName
                });
            }
            $scope.selectedDataSource.data($scope.selectedUserNames);
        };
        //To remove/delete the selected user when clicked on the delete icon beside the user name
        $scope.removeSelectedUser = function (item) {
            $scope.selectedDataSource.remove(item);
            delete $scope.selectedUserRows[(item.id)];
            // console.log($scope.selectedUserRows);
        }

        $scope.closeWindow = function () {
            $scope.assignUsersClose();
        };
        var userAccountTypes = [{
            value: 0,
            text: 'Undefined'
        }, {
            value: 1,
            text: 'Deloitte'
        }, {
            value: 2,
            text: 'Non-Deloitte'
        }, {
            value: 3,
            text: 'Service'
        }];

        var userStatusDescriptions = [{
            value: 'Enabled',
            text: 'Enabled'
        }, {
            value: 'Disabled',
            text: 'Disabled'
        }];

        $scope.listUsersDataSource = new kendo.data.DataSource({
            type: 'odata-v4',
            transport: {
                read: {
                    url: function (e) {
                        return apiService.user.get +
                            '?$select=id,lastName,firstName,email,accountType,' +
                            'userStatus,userStatusDescription,client&$expand=client,modules';
                    }
                },

                parameterMap: commonConfig.fixODataV4FilterParameterMap
            },
            error: function (e) {
                errorService.handle(e);
            },
            schema: {
                model: {
                    id: 'id'
                },
            },

            serverFiltering: true,
            pageSize: 5,
            sort: { field: "lastName", dir: "asc" },
            serverPaging: true,
            serverSorting: true,
        });

        var NON_DELOITTE_USER = 2;
        var DELOITTE_USER = 1;
        var SERVICE_USER = 3;

        $scope.listUsersOptions = { //usersList
            autoBind: false,
            dataBound: function (e) {
                if (!A_NDU_U_E) {
                    return false;
                }
                var items = e[0].sender.items();
                var that = this;
                items.each(function (index) {
                    var usr = that.dataItem(this);
                    if (usr.accountType === NON_DELOITTE_USER && $scope.selectedUserRows[usr.id]) {
                        this.className += " rowValidationError";
                    }
                });
            },
            scrollable: true,
            selectable: 'row', // ability to select only one row
            height: 287,
            filterable: {
                extra: false,
                operators: {
                    string: {
                        eq: 'Equal to',
                        startswith: 'Starts with',
                        contains: 'Contains',
                        doesnotcontain: 'Does not contain',
                        endswith: 'Ends with',
                        neq: 'Not equal to'
                    }
                }
            },
            pageable: {
                pageSizes: [5, 10, 15, 20],
                pageSize: 5,
                info: false
            },
            toolbarButtons: {
                treeView: false,
                filterFavorites: false,
                lockAll: false,
                mostRecent: false,
                checkAll: false,
                columnManager: false,
                presetsManager: false,
                exportManager: false,
                refresh: false
            },
            change: function (e) {
                var selectedRows = this.select();
                var selectedDataItems = [];
                for (var i = 0; i < selectedRows.length; i++) {
                    var dataItem = this.dataItem(selectedRows[i]);
                    selectedDataItems.push(dataItem);
                }

                var value = _.last(selectedDataItems);
                $timeout.cancel($scope.vldTimeoutPromise);

                if (initialSelectedUsers[value.id]) {
                    showNotification('To remove user from the group, please use row-level action on Users table');
                    return;
                }

                if (value.accountType === NON_DELOITTE_USER && A_NDU_U_E) {
                    $timeout((function (row, id) {
                        return function () {
                            if ($scope.selectedUserRows[id]) {
                                //$('input[type="checkbox"]', row).attr('disabled', 'disabled');
                            }
                        };
                    })(this.select()[0], value.id));
                    $scope.$apply((function (user_name, group_name) {
                        return function ($scope) {
                            $scope.users4GroupIssue.value = true;
                            $scope.users4GroupIssue.text = 'You cannot add user ' + user_name + ' to the group ' + group_name + ' because the group has a role that is not allowed for Non-Deloitte Users';

                            $scope.vldTimeoutPromise = $timeout(function () {
                                $scope.users4GroupIssue.value = false;
                            }, $scope.users4GroupIssue.timeout);
                        };
                    })(value.firstName + ' ' + value.lastName, $scope.selectedGroup ? $scope.selectedGroup.name : $scope.group.name));
                } else {

                    if (dataItem.accountType === SERVICE_USER) {
                        showNotification('Service user cannot be added to the groups');
                    } else if (dataItem.accountType === NON_DELOITTE_USER) {
                        if (!$scope.clientId || (dataItem.client && $scope.clientId !== dataItem.client.id)) {
                            showNotification('This user can be assigned only to group created for client ' + dataItem.client.name);
                        } else if ($scope.clientId && !dataItem.client) {
                            showNotification('Internal policy does not allow assigning this user to groups.');
                        }
                    } else {
                        $scope.$apply('users4GroupIssue.value = false;');
                    }
                }
            },
            tipCheckboxEnabled: function (dataItem) {
                if (initialSelectedUsers[dataItem.id]) {
                    // already added users should be unavailable to deselect
                    return false;
                }
                if (dataItem.accountType === SERVICE_USER) {
                    return false;
                }
                if (dataItem.accountType === DELOITTE_USER) {
                    return true;
                }
                if (dataItem.accountType === NON_DELOITTE_USER) {
                    if (A_NDU_U_E) {
                        return false;
                    }

                    if ($scope.clientId) {
                        return dataItem.client && dataItem.client.id === $scope.clientId;
                    } else {
                        return false;
                    }
                }

                return true;
            },
            columns: [{
                tipCheckbox: true
            }, {
                field: 'lastName',
                title: 'Last Name',
                groupable: false,
                sortable: true,
                width: 150,
                fullSearch: true
            }, {
                field: 'firstName',
                title: 'First Name',
                groupable: false,
                sortable: true,
                width: 150,
                fullSearch: true
            }, {
                field: 'email',
                title: 'Email',
                groupable: false,
                sortable: true,
                width: 150,
                fullSearch: true
            }, {
                field: 'accountType',
                title: 'User Type',
                groupable: false,
                values: userAccountTypes,
                filterable: true,
                sortable: true,
                width: 150,
            }, {
                field: 'userStatusDescription',
                title: 'Status',
                groupable: false,
                values: userStatusDescriptions,
                filterable: false,
                sortable: false,
                width: 150
            }, {
                title: 'Client Name',
                groupable: false,
                template: function (dataItem) {
                    return dataItem.client ? dataItem.client.name : 'N/A';
                },
                filterable: false,
                sortable: false,
                width: 150
            }]
        };


        function showNotification(message) {
            $scope.$apply(function () {
                $scope.users4GroupIssue.value = true;
                $scope.users4GroupIssue.text = message;

                $scope.vldTimeoutPromise = $timeout(function () {
                    $scope.users4GroupIssue.value = false;
                }, $scope.users4GroupIssue.timeout);
            });
        }
    }
})();
