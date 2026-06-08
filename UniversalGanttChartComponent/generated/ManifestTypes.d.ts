/*
*This is auto generated from the ControlManifest.Input.xml file
*/

// Define IInputs and IOutputs Type. They should match with ControlManifest.
export interface IInputs {
    displayMode: ComponentFramework.PropertyTypes.EnumProperty<"editable" | "readonly">;
    isSubgrid: ComponentFramework.PropertyTypes.EnumProperty<"no" | "yes">;
    viewMode: ComponentFramework.PropertyTypes.EnumProperty<"Quarter Day" | "Half Day" | "Day" | "Week" | "Month">;
    taskTypeMapping: ComponentFramework.PropertyTypes.StringProperty;
    displayDateFormat: ComponentFramework.PropertyTypes.EnumProperty<"datetime" | "date">;
    timeStep: ComponentFramework.PropertyTypes.WholeNumberProperty;
    fontSize: ComponentFramework.PropertyTypes.StringProperty;
    headerHeight: ComponentFramework.PropertyTypes.WholeNumberProperty;
    rowHeight: ComponentFramework.PropertyTypes.WholeNumberProperty;
    listCellWidth: ComponentFramework.PropertyTypes.WholeNumberProperty;
    columnWidthQuarter: ComponentFramework.PropertyTypes.WholeNumberProperty;
    columnWidthHalf: ComponentFramework.PropertyTypes.WholeNumberProperty;
    columnWidthDay: ComponentFramework.PropertyTypes.WholeNumberProperty;
    columnWidthWeek: ComponentFramework.PropertyTypes.WholeNumberProperty;
    columnWidthMonth: ComponentFramework.PropertyTypes.WholeNumberProperty;
    customHeaderDisplayName: ComponentFramework.PropertyTypes.StringProperty;
    customHeaderStartName: ComponentFramework.PropertyTypes.StringProperty;
    customHeaderEndName: ComponentFramework.PropertyTypes.StringProperty;
    customHeaderProgressName: ComponentFramework.PropertyTypes.StringProperty;
    customBackgroundColor: ComponentFramework.PropertyTypes.StringProperty;
    customBackgroundSelectedColor: ComponentFramework.PropertyTypes.StringProperty;
    customProgressColor: ComponentFramework.PropertyTypes.StringProperty;
    customProgressSelectedColor: ComponentFramework.PropertyTypes.StringProperty;
    entityDataSet: ComponentFramework.PropertyTypes.DataSet;
}
export interface IOutputs {
}
