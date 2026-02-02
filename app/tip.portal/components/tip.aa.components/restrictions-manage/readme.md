
# `Restriction Manager` or `Restriction Popup` component description

>**Terminology:**
>
> * Restriction == securable item
> * Entity - Role, User or Group. Any core item which have Authentication Statement (AuthZ)
> * AuthZ - Authentication Statement, describes `authStatements` property inside Entity

**AA component for adding or edition restrictions related to module + {Entity}**

**Main service:** `tip.portal.components.aa.restrictions-manage.api`

**File:** `services/restrictions-manage.srv.js`

## Basic usage example

```javascript
var restrictionsManager = $injector.get('tip.portal.components.aa.restrictions-manage.api');
var RMDriver = $inject.get('tip.portal.components.aa.{{role.rm-groups}}');

var modal = restrictionsManager(RMDriver).add(currentModule, entity); 
// arguments of .add method is subject for discussion in section about RMDriver
                            
modal.opened.then(function () {
    // modal has been opened and currently running
});
modal.result.then(function (updatedEntity) {
    // modal already closed, argument represents Entity with updated `authStatements` object
});
```

### General description

Restriction Manager (RM) is standard angular-ui modal (uibModal) with general proposal -- editing `authStatements` inside any entity with it (role, user, group, etc.).

On first step RM defines action:

* adding Auth Statement
* editing

#### Technical details about AuthZ

Currently we have 3 general entities: User, Role, Group. AuthZ defines relations between **two** of them and Module

Example of AuthZ related to **Role <-> Group** 

```js
{// Role
    ...
    "authStatements":[
        {
          "tipUserId": null,                                    // we DO NOT have User
          "tipGroupId": "99a362ee-139e-4cd3-b5fd-7a90719a9972", // we have Group
          "tipRoleId": "c1b3727e-8b42-4c7e-83cf-a2965bd843a6",  // we have Role
          "tipModuleId": "c9a71a7e-d8c0-e3bf-9da4-d121fc22d799",
          "createdOn": "2017-05-29T05:41:21.2979914-05:00",
          "createdBy": "30fe2dbf-aa6d-42d0-a18c-a55f04a11a50",
          "createdByName": "aartiukh",
          "lastModifiedOn": "2017-05-29T05:41:21.2979914-05:00",
          "lastModifiedBy": "30fe2dbf-aa6d-42d0-a18c-a55f04a11a50",
          "lastModifiedByName": "aartiukh",
          "id": "19c3d29e-7746-4e1b-aac2-3f032c821752",
          "tipSecurableSet": {
            "id": "65425eb9-bf9c-4048-bb24-33780caddc93",
            "items": [{
              "@odata.type": "#Deloitte.TiPAA.Common.DTOs.TipSecurableSetItemDto",
              "typeId": "53e7b8e2-6d90-42e8-8a42-2279141b33c6",
              "ids": [
                "b9244263-a270-4141-8ac8-aad8a888311b"
              ],
              "id": "59b2f660-d6c2-4d66-916f-d04eba9db786"
            }]
          }
        }
    ]
}
```

User or Group will have almost the same structure in authStatements context.

##### `tipSecurableSet`

* `authStatemnts` always have `tipSecurableSet` property with `items` sub-property;
* `tipSecurableSet.items` -- should be defined and CAN be empty array. So **Securable Set without restrictions is possible;**
* `tipSecurableSet.items[i]` should have `typeId` and at least one item inside `ids` array;

##### Securable Types

`tipSecurableSet.items[i].typeId`

Retrieve

```js
$injector.get('tip.portal.components.aa.api.module-service')
    .getModuleSecurableTypes(moduleId).then(function(listOfTypes){
        
    });
```

By Securable Types response, we define how we can request list of available restrictions related to Module. Each module provides own list of restrictions.

Current Type item example:

```json
{
    "name": "Entity",
    "tipModuleId": null,
    "route": "entities",
    "dataField": "Name",
    "filter": null,
    "resourceTypeId": "53e7b8e2-6d90-42e8-8a42-2279141b33c6",
    "id": "53e7b8e2-6d90-42e8-8a42-2279141b33c6"
}
```

If `tipModuleId` === null, then we must use SDS API endpoints for retrieving Restriction Items. Technically `tipModuleId: null`, is equal to `tipModuleId: "{{SDS module Id}}"`, but for some reasons, response contains `null`. 

Securable Type contains other important parts for retrieving restrictions:

* `route` - segment in URL which represents Securable Type in API
* `filter` - can be presented as additional adjustment in URL
* `dataField` - this property defines the Name of property where we can find title of restriction inside restriction item, because each module can have own naming policy of properties.

##### SDS ID

Id of SDS-module can be find in angular.constant

```js
var ccId = $injector.get('ccId');
```

#### Adding restrictions

Opens from editing screen of something (some Entity), for example Role. Role details have two related AuthZ which can be added: User and Group. 

For selecting Group we can use simple dropdown (or select) component. But, for selecting user it is better to use Grid with several important columns. 

Also we have Adding Roles on Group Details screen and Adding Roles on User details screens for Deloitte and Non-Deloitte users...

This is a lot of cases. That's why you can't 'just call' RM, you have to tune **Selecting related Entity for restrictions**.

##### Selecting related Entity for restrictions

This step of initialization of RM requires service like a driver. Driver defines required for RM properties, defines few methods for initialization and validations. Also Driver provides two general methods `add()` and `edit()`, list of arguments for them are not defined.

Both of methods (`add` and `edit`) must return options object for `uibModal.open()` [method](http://angular-ui.github.io/bootstrap/versioned-docs/0.14.3/#/modal). The most important part of it is `resolve.modalOptions` property like a function which returns options object for RM. So you are free to add additional properties into returned object to tune for example how will popup appears, but `resolve.modalOptions` method is mandatory required.

Example of returned options by `resolve.modalOptions()` method:

```js
{
    subMode: 'add',
    initEntity: initEntity, // this function described below
    entityComponent: 'dropdown', // `dropdown` or `grid` - UI component for selecting entity to add
    validateState: function(relatedEntity){ // optional method, called to validate selected entity
        if (condition) {
            return true; // selected entity is OK
        }
        return false; // selected entity is NOT OK
    },
    strings: { // dictionary of strings for popup, will be described below
        relatedEntityTitle: 'Choose role',
        kendoWindowTitle: 'Manage restrictions'
        // ...
    },
    keys: { // the key to define relations between Entities inside authStatemnets item
        relEntityId: 'tipRoleId', // entity which we are adding or editing 
                                  // OR entity to create relation to holder (entityId)
        relEntity: 'tipRole',  // we have to define at least part of the model
        entityId: 'tipGroupId' // main holder entity
    },
    module: module, // module object, required to create new statements
    moduleId: module.id,
    entity: angular.copy(group), // holder object, as a suggestion, send copy of the object,
    // instead of point to object itself, to prevent changes inside object, but Cancel action in modal.
    relatedEntity_id: role_id // this property required for EDIT mode
}
```

Selecting component here defines by to properties:

* `entityComponent` - currently supported two components: `dropdown` and `grid`
* `initEntity` - which should be a function.

###### `initEntity($c, $injector, modalOptions)`

This method will be called on DataSource initialization step.

**Result:**  object with structure:

```js
{
    entityOptions: { // required
        ... // classic Kendo UI options for Kendo UI component (DropDown or Grid)
        [dataSource: {...}] // if presented, will be created by `new kendo.data.dataSource()`
    },
    [selectEntityDataSource: {...}] // if presented, will be created by 
            // `new kendo.data.dataSource()` -- requires for Grid component
            // then will be activated by `.read()`
    [selectedEntityDefer: $q.defer()] // must be presented if `selectEntityDataSource` exists,
            // will be added to main Promises list, 
            // so must be resolved with results in `selectEntityDataSource`
}
```

**Arguments**

`$c` - context object

```javascript
{
    filterAdded(response, messAllAdded, messNoEntities, module_name),
    $scope: $scope,
    adjustDropDownWidth: adjustDropDownWidth,
    alreadyAddedRelEntities: alreadyAddedRelEntities,
    apiService: apiService,
    errorService: errorService
}
```

`filterAdded(response, messAllAdded, messNoEntities, module_name)` - should be used for catching cases, when All Related Entities already added into Entity or response is empty.

**Arguments of filterAdded**

* `response` - response of your request for filling list of items for adding into new `authStatemnt` inside entity;
* `messAllAdded` - string which will be showed if all items in `response` already presented inside other items in `authStatements`;
* `messNoEntityes` - string which will be showed if `response` is empty.

This method also supports to replace `%module%` inside messages by value of `module_name` argument.

`$scope` represents scope of RM controller, please use only described here methods in it, to be safe from bugs during changes in RM.

`adjustDropDownWidth` - helper function which can be used for DropDown component to fix autoWidth for DropDown list. Just use it for `open` property in case `entityComponent: 'dropdown'`. RM does not force to use it.

`alreadyAddedRelEntities` - list of id's which are already added.

`apiService` and `errorService` is default services 
`tip.portal.components.aa.end-point.end-point-service` and
`tip.portal.components.aa.handler.errorService`

**Result:** filtered array of items which are not already added.

###### Other arguments of `initEntity` method

`$injector` is classic Angular `$injector` for an internal use.

`modalOptions` - full object of current modal options, you can use it to get strings or other values to make your code more configurable by editing only `modalOptions`

##### Strings

There are only two strings required: 

* `relatedEntityTitle`: title for selecting related entity
* `kendoWindowTitle`: popup title

You can add any additional strings and use it from `initEntity` via `modalOptions.strings`. It's a good idea to store all such strings in one place.

#### Editing

All the same, but your `modalOptions`, must set subMode to 'edit' and provide additional property:

* `relatedEntity_id: {{ID of entity to edit}}`

### `$c.$scope` public methods

```js
$c.$scope.showEntityError(text, type); // show error popover for related entity
$c.$scope.showEntityErrorA(text, type); // version via $apply

$c.$scope.hideEntityError(); // hide error popover for related entity
$c.$scope.hideEntityErrorA();

$c.$scope.setEntityValue(v); // set related Entity Value
$c.$scope.setEntityValueA(v);

$c.$scope.setRelatedEntityTitle(title); // change Entity Titel near entity selection component
$c.$scope.setRelatedEntityTitleA(title);

$c.$scope.setValidationState(state); // set current state about Is selected entoity valid?
$c.$scope.setValidationStateA(state);

$c.$scope.showLoadingError(message); // will hide all modal controls (except Cancel/Apply buttons) with `message`,
                                     // there is no unblocking method, only restart RM

$c.$scope.errorLoading(e); // must be used as AJAX Error hendler in dataSources (instead of default errorService)
```
