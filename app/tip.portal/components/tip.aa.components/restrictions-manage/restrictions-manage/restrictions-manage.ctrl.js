(function () {
    'use strict';

    angular
        .module('tip.portal.components.aa.restrictions-manage')
        .factory('restriction-manager-cache', ['$cacheFactory', function ($cacheFactory) {
            return $cacheFactory('restriction-manager');
        }])
        .controller('tip.portal.components.aa.restrictions-manage.ctrl', ManageRestrictionsController);

    ManageRestrictionsController.$inject = ['$scope', '$injector', '$timeout', '$q', 'commonConfig',
        'tip.portal.components.aa.end-point.end-point-service',
        'tip.portal.components.aa.handler.errorService',
        'tip.portal.components.aa.api.module-service',
        'tip.portal.components.aa.restrictions-manage.helper',
        'CONFIG', 'modalOptions',
        'tipNotification', 'tipLoader', 'restriction-manager-cache', 'tipSecurity', 'tipHelperFactory'];

    /**
     * restriction and securable-set in variable naming in code are similar entity
     */
    function ManageRestrictionsController($scope, $injector, $timeout, $q, commonConfig,
                                          apiService, errorService, moduleService,
                                          $helper, CONFIG, modalOptions,
                                          tipNotification, tipLoader, AuthZCache, tipSecurity, tipHelperFactory) {

        tipLoader.start();
        var allPromises = [];
        var $typeAndUrl;
        $scope.presets = [];

        $scope.selectedType = '';
        $scope.updateStarted = false;
        $scope.securableSetTypes = null;
        $scope.selectedRows = {};

        $scope.restrictions = [];

        $scope.entityComponent = ''; // template url for ng-include

        $scope.closeInProgress = false; // if true - next closeWindow() call will dismiss popup without changes
        $scope.applyBtnDisabled = true;

        $scope.selectedEntity = {value: ''};

        // validation popover for selected entity
        $scope.selectedEntityIssue = {value: false, text: '', type: 'warning'};

        $scope.modeAddNew = false;// if true - show control for choosing Entity

        $scope.nameUpdateBtn = 'Apply';
        $scope.initializing = true;

        // if validations.entity === false, then we blocking any activities for restrictions list and type selection
        // can be managed by caller via implementing method modalOptions.validateState({selected entity})
        // or directly by $scope.setValidationState{A}(state: boolean)
        $scope.validations = {entity: true};

        // can hide all controls with message in case when all roles/groups/users/etc already in use
        // and there are no possibility to add something new
        $scope.loadingError = {isError: false, message: ''};

        $scope.strings = modalOptions.strings;
        $scope.readOnly = !!modalOptions.readOnly;

        var prSecurableTypes = getModuleSecurableTypes($injector, AuthZCache, modalOptions.moduleId, moduleService, errorService)
            .then(function (data) {
                $scope.securableSetTypes = data;
                $typeAndUrl = $helper.typesAndUrls(data, modalOptions.moduleId);
                return data;
            })
            .catch($scope.errorLoading);

        $scope.restrictionsList = $helper.createSimpleDataSource([]);
        $scope.restrictionsSimpleList = [];

        /**
         * cover case when changes made by user in Edit subMode leads to result same as on start
         *  - initial state -> changes -> initial state
         * @type {Array}  array of restriction item id's
         */
        var initialRestrictionIdsList = [];

        /**
         * @var {Function} is Apply button should be disabled?
         */
        var isApplyBtnDisabled;

        if (modalOptions.subMode === 'edit') {
            $scope.validations.entity = true;
            // cover case when changes made by user in Edit subMode
            // leads to result same as on start - initial state -> changes -> same initial state
            var funcIsRestrictionsWereChanged = function (currentList, _const) {
                if (currentList.length !== _const.length) {
                    return true;
                }
                for (var i = 0; i < currentList.length; i++) {
                    if (_const.indexOf((currentList[i].id || currentList[i].Id)) === -1) {
                        return true;
                    }
                }
                return false;
            };

            isApplyBtnDisabled = function () {
                var internal_result = ($scope.initializing || !funcIsRestrictionsWereChanged($scope.restrictionsSimpleList, initialRestrictionIdsList));

                if (!internal_result && _.isFunction(modalOptions.validateState)) {
                    return !modalOptions.validateState($scope.selectedEntity.value);
                }
                return $scope.readOnly || internal_result;
            };
        } else {
            isApplyBtnDisabled = function () {
                var internal_result = ($scope.initializing || !$scope.selectedEntity.value);

                if (!internal_result && _.isFunction(modalOptions.validateState)) {
                    return !modalOptions.validateState($scope.selectedEntity.value);
                }
                return internal_result;
            };
        }

        $scope.restrictionsList.bind('change', function (e) {
            $scope.restrictionsSimpleList = _.map(this.data(), function (item) {
                return item.entityType ? item : undefined;
            });

            updateRestrictionsTreeview(this.data());

            $scope.applyBtnDisabled = isApplyBtnDisabled();
            $scope.closeInProgress = false;
        });

        $scope.$watch('selectedEntity.value', function (newValue, oldValue) {
            $scope.applyBtnDisabled = isApplyBtnDisabled();
            $scope.closeInProgress = false;
            // controlling state of Search input inside tipGrid, while tipGrid doesn't have own enabled/disabled state
            if (!$scope.validations.entity) {
                $('.restrictions-module .full-search-form-container input').attr('disabled', 'disabled');
                $('.restrictions-module #commonManagerGrid .k-grid-pager a').addClass('k-state-disabled');
            } else {
                $('.restrictions-module .full-search-form-container input').removeAttr('disabled');
                $('.restrictions-module #commonManagerGrid .k-grid-pager a').removeClass('k-state-disabled');
            }
        });

        var _dataSources;
        _dataSources = $helper.init_getDataSources($scope, $injector, apiService, errorService, modalOptions, prSecurableTypes);

        if (modalOptions.subMode === 'add') {
            $scope.entityOptions = _dataSources.entityOptions;
            if ($scope.entityOptions.dataSource) {
                $scope.entityOptions.dataSource = new kendo.data.DataSource($scope.entityOptions.dataSource);
            }

            if (_dataSources.selectEntityDataSource) {
                $scope.selectEntityDataSource = new kendo.data.DataSource(_dataSources.selectEntityDataSource);
                allPromises.push(_dataSources.selectedEntityDefer.promise);
                $scope.selectEntityDataSource.read();
            }
        }

        $scope.securableSetTypesOptions = {
            dataTextField: 'name',
            autoWidth: true,
            open: $helper.adjustDropDownWidth,
            dataValueField: 'id',
            valuePrimitive: true,
            change: function () {
                var currentType = _.find($scope.securableSetTypes, function (item) {
                    return item.resourceTypeId === $scope.selectedType;
                });

                if (currentType) {
                    $scope.selectedTypeDataField = currentType.dataField;
                }

                setListOfColumns(currentType);
                setTooltipText(currentType);

                // clean search field
                $scope.clearSearch();

                $scope.$evalAsync(
                    function ($scope) {
                        $scope.updateStarted = $scope.selectedType !== '';
                    }
                );
                if ($scope.selectedType && $scope.selectedType === tipSecurity.SECURABLE_TYPE.UI_COMPONENT) {
                    // get new data

                    $scope.commonDataSources = new kendo.data.DataSource({
                        data: tipSecurity.getUIComponentsList(),
                        schema: {
                            model: {
                                id: 'id'
                            }
                        }
                    });

                    $timeout(function () {
                        $scope.grid.commonManagerGrid.dataSource.read();
                        $scope.grid.commonManagerGrid.dataSource.page(1);
                    }, 200);

                } else if ($scope.selectedType && $scope.selectedType !== tipSecurity.SECURABLE_TYPE.UI_COMPONENT) {
                    var s = $typeAndUrl.getCustomFilter($scope.selectedType);
                    $timeout(function () {
                        $scope.grid.commonManagerGrid.dataSource._filter ? $scope.grid.commonManagerGrid.dataSource.filter(s || {}) : $scope.grid.commonManagerGrid.dataSource.read();
                        $scope.grid.commonManagerGrid.dataSource.page(1);
                    }, 200);
                } else {
                    // reset data
                    $scope.commonDataSources.data([]);
                }
            },
            dataSource: _dataSources.securableSetTypes
        };

        function renameSecurableNameProperty(filters, type) {
            filters.forEach(function (item) {
                if (_.isArray(item.filters)) {
                    renameSecurableNameProperty(item.filters, type);
                } else if (item.field === '_$title') {
                    if (type.resourceTypeId === tipSecurity.RESOURCE_TYPE.LOCAL_CLIENT || type.resourceTypeId === tipSecurity.RESOURCE_TYPE.GLOBAL_CLIENT) {
                        item.field = $helper.capitalizeFirstLetter(type.dataField);
                    } else {
                        item.field = type.dataField;
                    }
                }
                if (item.field && item.field === type.dataField) {
                    item.ignoreCase = true;
                }
            });
        }

        var commonGridJQelement, commonGridContentJQelement, searchInput;
        var filter, odataFilter;

        var _commonDataSources = new kendo.data.DataSource({
            type: 'odata-v4',
            transport: {
                read: {
                    url: function () {
                        return $typeAndUrl.getCurrentUrl($scope.selectedType) + '&$orderby=' + $typeAndUrl.getDataFieldName($scope.selectedType);
                    },
                    type: 'GET'
                },
                parameterMap: function (options, type) {
                    if (type === 'read') {
                        if ($scope.selectedType === tipSecurity.RESOURCE_TYPE.LOCAL_CLIENT || $scope.selectedType === tipSecurity.RESOURCE_TYPE.GLOBAL_CLIENT) {
                            options.term = searchInput && searchInput.val() ? searchInput.val() : '*';
                            options.searchFields = 'LClientName';
                            options.searchType = 'Contains';
                        } else {
                            options.filter = odataFilter;
                        }
                    }
                    var json = commonConfig.fixODataV4FilterParameterMap(options, type);
                    json.$top = CONFIG.ccTop || 50;
                    delete json.$count;
                    delete json.$skip;

                    return json;
                }
            },
            requestStart: function (e) {
                $timeout(function () {
                    if (!commonGridJQelement) {
                        commonGridJQelement = $('.modal-dialog .grid');
                    }
                    if (!commonGridContentJQelement) {
                        commonGridContentJQelement = $('.modal-dialog .k-grid-content');
                    }
                    if (!searchInput) {
                        searchInput = $('.restrictions-module .full-search-form-container input');
                    }
                    // showing own loader for restriction items, because integrated have a bug

                    if($scope.selectedType) {
                        tipLoader.stopComponentLoader(commonGridContentJQelement);
                        tipLoader.startComponentLoader(commonGridJQelement, 'sm');
                    }

                    searchInput.attr('disabled', 'disabled');
                });
            },
            requestEnd: function (e) {
                var selectedRows = {};
                angular.copy($scope.selectedRows, selectedRows);

                for (var selectedRow in $scope.selectedRows) {
                    if ($scope.selectedRows.hasOwnProperty(selectedRow)) {
                        delete $scope.selectedRows[selectedRow];
                    }
                }

                $timeout(function () {
                    angular.merge($scope.selectedRows, selectedRows);
                    $timeout(function () {
                        tipLoader.stopComponentLoader(commonGridJQelement);
                        searchInput.removeAttr('disabled');
                    }, 50);
                });
            },
            error: function (e) {
                errorService.handle(e);
                searchInput.removeAttr('disabled');
            },
            change: function (e) {
                var newFilter = e.sender.filter();
                if (newFilter && newFilter.filters) {
                    var t = $typeAndUrl.getTypeById($scope.selectedType);
                    renameSecurableNameProperty(newFilter.filters, t);
                }
                if (!isEqual(filter, newFilter)) {
                    $timeout(function () {
                        $scope.grid.commonManagerGrid.dataSource.read();
                    }, 250);
                }
                odataFilter = newFilter;
                filter = angular.copy(newFilter);
            },
            schema: {
                data: function (response) {
                    if (response.value || response.DataPage) {
                        var type = $typeAndUrl.getTypeById($scope.selectedType);
                        var restriction = _.find($scope.restrictions, function (item) {
                            return item.typeId === type.id;
                        });
                        var data = response.value || response.DataPage;
                        data.forEach(function (item) {
                            item.id = item.id ? item.id : item.Id;
                            item.entityType = type.id;
                            item.entityTypeName = type.name;
                            item.restrictionId = restriction && restriction.id || '';
                            item._$title = item[type.dataField];
                        });
                        return data;
                    }
                    return response;
                },
                total: function (response) {
                    return response.value && response.value.length || response.DataPage && response.DataPage.length || 0;
                },
                model: {
                    id: 'id'
                }
            },
            pageSize: 5,
            serverFiltering: false,
            serverPaging: false
        });
        $scope.commonDataSources = _commonDataSources;

        $scope.commonOptions = {
            autoBind: false,
            scrollable: true,
            groupable: false,
            filterable: false,
            height: 287,
            fullSearchDebounce: 1000,
            pageable: {
                messages: {empty: 'No matching records were found.'},
                pageSizes: [5, 10, 15, 20],
                pageSize: 5,
                info: true,
                buttonCount: 4
            },
            spinnerOptions: {
                hideSpinner: true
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
            columns: [
                {
                    tipCheckbox: true
                }, {
                    title: 'Name',
                    field: '_$title',
                    fullSearch: true
                }
            ]
        };

        $scope.removeRestriction = function (id) {
            var dataItem = $scope.restrictionsList.get(id);

            if (!dataItem) {
                return;
            }

            $scope.restrictionsList.remove(dataItem);

            for (var selectedRow in $scope.selectedRows) {
                if ($scope.selectedRows.hasOwnProperty(selectedRow) && selectedRow === id) {
                    delete $scope.selectedRows[selectedRow];
                    break;
                }
            }
        };

        $scope.resetEntity = function () {
            $scope.selectedEntity.value = '';
            $scope.relatedEntityTitle = $scope.strings.relatedEntityTitle;
        };

        $scope.clearSearch = function () {
            if (searchInput) {
                searchInput.val('');
            }
        };

        $scope.showEntityError = function (text, type) {
            $scope.selectedEntityIssue.text = text;
            $scope.selectedEntityIssue.value = true;
            $scope.selectedEntityIssue.type = type || 'warning';
        };

        $scope.showEntityErrorA = function (text, type) {
            $scope.$apply(function ($scope) {
                $scope.showEntityError(text, type);
            });
        };

        $scope.hideEntityError = function () {
            $scope.selectedEntityIssue.value = false;
        };

        $scope.hideEntityErrorA = function () {
            $scope.$apply(function ($scope) {
                $scope.hideEntityError();
            });
        };

        $scope.setEntityValue = function (v) {
            $scope.selectedEntity.value = v;
        };

        $scope.setEntityValueA = function (v) {
            $scope.$apply(function ($s) {
                $s.setEntityValue(v);
            });
        };

        $scope.setRelatedEntityTitle = function (title) {
            $scope.relatedEntityTitle = title;
        };

        $scope.setRelatedEntityTitleA = function (title) {
            $scope.$apply(function ($s) {
                $s.setRelatedEntityTitle(title);
            });
        };

        $scope.setValidationState = function (state) {
            $scope.validations.entity = state;
            $scope.applyBtnDisabled = !state;
        };

        $scope.setValidationStateA = function (state) {
            $scope.$apply(function ($s) {
                $s.setValidationState(state);
            });
        };

        $scope.showLoadingError = function (message) {
            $scope.loadingError.isError = true;
            $scope.loadingError.message = message;
        };

        $scope.errorLoading = function (e) {
            tipLoader.stop();
            var errorS = errorService.handle(e);
            $scope.showLoadingError(errorS[0]);
        };

        $scope.startLoading = function (component) {
            tipLoader.start();
        };

        $scope.stopLoading = function (component) {
            tipLoader.stop();
        };


        $scope.addChecked = function () {
            if ($scope.readOnly) {
                return false;
            }
            var data = $scope.restrictionsList.data();
            var typeId = $scope.selectedType;
            var new_data = [], old_data = [];

            if ($scope.selectedRows.length === 0) {
                // restrictionList can store few types of restrictions,
                // but selectedRows can handle only current selected type of items
                // so we have to remove items only for currently selected type
                _.forEach(data, function (item) {
                    if (item.entityType === typeId) {
                        $scope.restrictionsList.remove($scope.restrictionsList.get(item.id));
                    }
                });
                return;
            }

            _.forEach($scope.selectedRows, function (selectedRow) {
                if (!_.some(data, function (item) {
                        return item.id === selectedRow.id;
                    })) {
                    // add new items
                    new_data.push(selectedRow);
                }
            });

            _.forEach(data, function (item) {
                if (!$scope.selectedRows[item.id] && item.entityType === typeId) {
                    old_data.push(item.id);
                }
            });

            if (old_data.length > 0) {
                old_data.forEach(function (item) {
                    $scope.restrictionsList.remove($scope.restrictionsList.get(item));
                    AuthZCache.remove(item.id);
                });
            }

            if (new_data.length > 0) {
                new_data.forEach(function (item) {
                    $scope.restrictionsList.add(item);
                    AuthZCache.put(item.id, item);
                });
            }
        };

        $scope.closeWindow = function (force) { // argument should be re-factored into dictionary for second method argument
            if (force) {
                $scope.$close(false);
                return;
            }

            if ($scope.applyBtnDisabled) {
                $scope.$close(false);
            } else if ($scope.closeInProgress) {
                $scope.$close(false);
            } else {
                $scope.cancelPopoverText = 'Click Cancel button again to Confirm';
                $scope.cancelPopoverShow = true;
                $timeout(function () {
                    $scope.cancelPopoverShow = false;
                }, 5000);
                $scope.closeInProgress = true;
            }
        };

        $scope.saveRestrictions = function () {
            for (var i = 0; i < $scope.restrictionsSimpleList.length; i++) {
                if ($scope.restrictionsSimpleList[i].isRemoved) {
                    tipNotification.showToasterMessage('The role contains deleted restrictions. Please remove them and then proceed.', 'warning', null, false);
                    return;
                }
            }

            if (!$scope.validations.entity) {
                $scope.applyBtnDisabled = true;
                return;
            }
            var relEntity, eId = $scope.selectedEntity.value.id;
            if (modalOptions.subMode === 'add') {
                if ($scope.selectEntityDataSource) {
                    relEntity = $scope.selectEntityDataSource.get(eId);
                } else {
                    relEntity = $scope.entityOptions.dataSource.get(eId);
                }
            }

            var result = $helper._saveChanges($scope.restrictionsSimpleList, modalOptions, eId, relEntity);

            if (modalOptions.callback) {
                tipLoader.start();
                modalOptions.callback(result)
                    .then(function (response) {
                        tipLoader.stop();
                        $scope.$close(response);
                    })
                    .catch(function (e) {
                        tipLoader.stop();
                        errorService.handle(e);
                    });
            } else {
                $scope.$close(result);
            }
        };

        ////////
        $helper.init_CommonMode($injector, $scope, $helper, modalOptions, prSecurableTypes)
            .then(function (result) {
                return $q.all(allPromises.concat(result)).then(function (res) {
                    if (_.isArray(res) && _.isArray(res[0])) {
                        // here (on EDIT mode) we have Array of Arrays in `res`
                        // each array describes list of restrictions for one type
                        var rs = _.flatten(res); // merge them into one flat array

                        // if we are using shorter API like `/securableset(ID)/..`
                        // on this step `rs` can by inconsistent with unsaved list of restrictions
                        // AuthZCache stores restrictions it self without any connection to securableSets,
                        // so we have to recheck all securableSets
                        var scSet = $helper.getCurrentSecurableSet(modalOptions);

                        var currentRS_ids = {}; // {securableSetTypeId: [restrictionsIds]}
                        _.forEach(scSet.items, function (t) {
                            // after kendo DataSources
                            currentRS_ids[t.typeId] = _.map(t.ids, function (item, key) {
                                if (key - 0 === key) {
                                    return item;
                                }
                            });
                        });

                        var N_rs = [];

                        _.forIn(currentRS_ids, function (arr, securableSetTypeId) {
                            arr.forEach(function (id) {
                                var f = _.find(rs, function (item) {
                                    return item.id === id || item.Id === id;
                                });
                                if (f) {
                                    N_rs.push(f);
                                }
                            });
                        });

                        //////////////

                        // used in isApplyBtnDisabled to cover case when changes made by user in Edit subMode
                        // leads to result same as on start - initial state -> changes -> same as initial state
                        initialRestrictionIdsList = _.map(N_rs, function (item) {
                            return item.id || item.Id;
                        });

                        $scope.restrictionsList.data(N_rs);
                        $scope.selectedType = N_rs[0].entityType; // take type of first item to pre-select in Securable Items Types comboBox

                        // create dictionary of pre-select securable items in grid
                        var restrictionList = $scope.restrictionsList.data();
                        var restrictionListLength = restrictionList.length;
                        for (var i = 0; i < restrictionListLength; i++) {
                            var dataItem = restrictionList[i];
                            if (!dataItem.id) {
                                // here we have inconsistency with backend side,
                                // part of id's uses uppercase for property name - Id
                                dataItem.id = dataItem.Id;
                            }
                            if (!$scope.selectedRows[dataItem.id]) {
                                $scope.selectedRows[dataItem.id] = dataItem;
                            }
                        }

                        // load Securable Items for selected type
                        var currentType = _.find($scope.securableSetTypes, function (item) {
                            return item.resourceTypeId === $scope.selectedType;
                        });

                        if (currentType) {
                            $scope.selectedTypeDataField = currentType.dataField;
                        }

                        setListOfColumns(currentType);
                        setTooltipText(currentType);

                        // clean search field
                        $scope.clearSearch();

                        $scope.$evalAsync(
                            function ($scope) {
                                $scope.updateStarted = $scope.selectedType !== '';
                            }
                        );
                        if ($scope.selectedType && $scope.selectedType === tipSecurity.SECURABLE_TYPE.UI_COMPONENT) {
                            // get new data

                            $scope.commonDataSources = new kendo.data.DataSource({
                                data: tipSecurity.getUIComponentsList(),
                                schema: {
                                    model: {
                                        id: 'id'
                                    }
                                }
                            });

                            $timeout(function () {
                                $scope.grid.commonManagerGrid.dataSource.read();
                            }, 200);

                        } else if ($scope.selectedType && $scope.selectedType !== tipSecurity.SECURABLE_TYPE.UI_COMPONENT) {
                            var s = $typeAndUrl.getCustomFilter($scope.selectedType);
                            $timeout(function () {
                                $scope.grid.commonManagerGrid.dataSource._filter ? $scope.grid.commonManagerGrid.dataSource.filter(s || {}) : $scope.grid.commonManagerGrid.dataSource.read();
                            }, 200);
                        } else {
                            // reset data
                            $scope.commonDataSources.data([]);
                        }


                        // show Securable Items Type, List of Securable items, selected Securable Items (Restrictions)
                        $scope.updateStarted = true;
                    }
                    delete $scope.initializing;
                });

            }).catch(function (e) {
            tipLoader.stop();
            errorService.handle(e);
        }).finally(function () {
            tipLoader.stop();
        });

        $scope.clearSearch();


        // handle Treeview
        function updateRestrictionsTreeview(data) {
            // group data by entity type
            var groupData = {};
            data.forEach(function (item) {
                var currentType = _.find($scope.securableSetTypes, function (securableSetType) {
                    return securableSetType.resourceTypeId === item.entityType;
                });

                if (!groupData[item.entityType]) {
                    var columns = [];

                    columns.push({
                        field: 'id',
                        width: '55px',
                        headerTemplate: '<span class="col-header-title remove-action-header">Delete</span><span class="ellipsis">&#8230;</span>',
                        template: function (dataItem) {
                            return '<span class="remove-action-body" ng-click="executors.id(dataItem.id)" data-is-removed="' + dataItem.isRemoved + '"><i class="glyphish-trash action-icon blue-grey icon-sm ng-scope"></i></span>';
                        },
                        executor: function (id) {
                            if ($scope.readOnly) {
                                return false;
                            }
                            $scope.removeRestriction(id);
                        }
                    });

                    currentType.attributes.forEach(function (dataField) {
                        columns.push({
                            field: dataField.name,
                            fullSearch: false,
                            headerTemplate: '<span class="col-header-title">' + dataField.label + '</span><span class="ellipsis">&#8230;</span>',
                            hidden: false,
                            hideDisabled: false,
                            sortable: false,
                            template: "<span ng-bind='dataItem." + dataField.name + "'>#: data." + dataField.name + "#</span>",
                            title: dataField.label
                        });
                    });

                    var _idName = 'id';
                    if (!item[_idName]) {
                        _idName = 'Id';
                    }

                    groupData[item.entityType] = {
                        entityType: currentType,
                        columns: columns,
                        data: [],
                        idName: _idName,
                        isRemoved: !!item.isRemoved
                    };
                }

                var dataItem = {
                    id: item[groupData[item.entityType].idName]
                };

                currentType.attributes.forEach(function (dataField, i) {
                    var fieldName = dataField.name.split('.')[0];
                    if (item.isRemoved && i === 0) {
                        // for the complex fields
                        dataItem[fieldName] = item.Name;
                    } else {
                        // for the complex fields
                        dataItem[fieldName] = item[fieldName];
                    }
                });

                groupData[item.entityType].data.push(dataItem);
            });

            // compose data for HierarchicalDataSource
            var resultData = [];
            var expandModel = {};
            if ($scope.treeIDS.dataItems) {
                $scope.treeIDS.dataItems().forEach(function (item) {
                    expandModel[item.id] = item.expanded;
                });
            }
            Object.keys(groupData).forEach(function (name) {
                var item = groupData[name];
                var itemName = item.entityType.name;
                var element = {
                    id: itemName,
                    expanded: expandModel[itemName],
                    name: itemName + ' - ' + item.data.length + ' item(s)',
                    isHeader: true,
                    items: [
                        {
                            isBody: true,
                            dataSource: new kendo.data.DataSource({
                                data: item.data,
                                schema: {
                                    model: {
                                        id: 'id'
                                    },
                                    total: function (response) {
                                        return item.data.length;
                                    }
                                }
                            }),
                            presets: [],
                            options: {
                                __opts: {
                                    dataBound: function(e) {
                                      this.element.find('tr:has([data-is-removed="true"])').addClass('selected-restriction-removed');
                                    },
                                    autoBind: true,
                                    scrollable: true,
                                    groupable: false,
                                    filterable: false,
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
                                    actions: [{
                                        title: 'Delete',
                                        icon: '<i class="glyphish-trash action-icon blue-grey icon-sm"></i>',
                                        callback: function (dataItem) {
                                            $scope.removeRestriction(dataItem.id);
                                        }
                                    }],
                                    columns: item.columns
                                }
                            }
                        }
                    ]
                };

                resultData.push(element);
            });

            $scope.treeData = new kendo.data.HierarchicalDataSource({data: resultData});
        }

        $scope.treeIDS = {};
        $scope.getOptions = function (options) {
            return options.__opts;
        };

        var defaultSearchText = 'Not more then 300 records are displayed for your search criteria.' +
            'If you cannot locate restriction item you are searching for in the list, try to' +
            'narrow down your search.';

        function setTooltipText(currentType) {
            var searchText;

            if (currentType.attributes.length > 1) {
                searchText = 'You can search on ' + currentType.attributes.filter(function (dataField) {
                    return dataField.searchable;
                }).map(function (dataField) {
                    return dataField.label;
                }).join(', ');
            }

            $scope.searchText = defaultSearchText;
            if (searchText) {
                $scope.searchText = searchText + '. ' + $scope.searchText;
            }
        }

        function setListOfColumns(currentType) {
            $scope.commonOptions.columns.splice(1, $scope.commonOptions.columns.length);

            currentType.attributes.forEach(function (dataField) {
                $scope.commonOptions.columns.push({
                    field: dataField.name,
                    fullSearch: dataField.searchable,
                    headerTemplate: '<span class="col-header-title">' + dataField.label + '</span><span class="ellipsis">&#8230;</span>',
                    hidden: false,
                    hideDisabled: false,
                    sortable: true,
                    template: "<span ng-bind='dataItem." + dataField.name + "'>#: data." + dataField.name + "#</span>",
                    title: dataField.label
                });
            });
        }
    }

    function getModuleSecurableTypes($injector, AuthZCache, moduleId, moduleService) {
        var defer = $injector.get('$q').defer();
        var CACHE_PREFIX = 'SecurableTypesByModule_';
        var data = AuthZCache.get(CACHE_PREFIX + moduleId);

        if (data) {
            $injector.get('$timeout')(function () {
                defer.resolve(data);
            });
        } else {
            moduleService.getModuleSecurableTypes(moduleId).then(function (data) {
                AuthZCache.put(CACHE_PREFIX + moduleId, data.value);
                defer.resolve(data.value);
            }).catch(function (e) {
                defer.reject(e);
            });
        }
        return defer.promise;
    }

    function isEqual(value, other) {

        if (value === null && other === null || value === undefined && other === undefined) {
            return true;
        }
        // Get the value type
        var type = Object.prototype.toString.call(value);

        // If the two objects are not the same type, return false
        if (type !== Object.prototype.toString.call(other)) {
            return false;
        }

        // If items are not an object or array, return false
        if (['[object Array]', '[object Object]'].indexOf(type) < 0) {
            return false;
        }

        // Compare the length of the length of the two items
        var valueLen = type === '[object Array]' ? value.length : Object.keys(value).length;
        var otherLen = type === '[object Array]' ? other.length : Object.keys(other).length;
        if (valueLen !== otherLen) {
            return false;
        }

        // Compare two items
        var compare = function (item1, item2) {

            // Get the object type
            var itemType = Object.prototype.toString.call(item1);

            // If an object or array, compare recursively
            if (['[object Array]', '[object Object]'].indexOf(itemType) >= 0) {
                if (!isEqual(item1, item2)) {
                    return false;
                }
            }

            // Otherwise, do a simple comparison
            else {

                // If the two items are not the same type, return false
                if (itemType !== Object.prototype.toString.call(item2)) {
                    return false;
                }

                // Else if it's a function, convert to a string and compare
                // Otherwise, just compare
                if (itemType === '[object Function]') {
                    if (item1.toString() !== item2.toString()) {
                        return false;
                    }
                } else {
                    if (item1 !== item2) {
                        return false;
                    }
                }

            }
        };

        // Compare properties
        if (type === '[object Array]') {
            for (var i = 0; i < valueLen; i++) {
                if (compare(value[i], other[i]) === false) {
                    return false;
                }
            }
        } else {
            for (var key in value) {
                if (value.hasOwnProperty(key)) {
                    if (compare(value[key], other[key]) === false) {
                        return false;
                    }
                }
            }
        }

        // If nothing failed, return true
        return true;

    }

})();
