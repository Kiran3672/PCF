import * as React from "react";

export interface LinkingContextValue {
  isLinkingMode: boolean;
  onDependencyCreate: (sourceId: string, targetId: string) => void;
}

export const LinkingContext = React.createContext<LinkingContextValue>({
  isLinkingMode: false,
  onDependencyCreate: () => {},
});
