import React from 'react';
import { MemoryRouter, useInRouterContext } from 'react-router';

/** Les composants qui contiennent des liens marchent seuls, ou dans le routeur de l'app s'il existe. */
export const withRouter = <C extends React.ComponentType<any>>(Component: C): C => {
    const Wrapped = (props: React.ComponentProps<C>) => {
        const content = React.createElement(Component, props);
        return useInRouterContext() ? content : <MemoryRouter>{content}</MemoryRouter>;
    };
    return Wrapped as unknown as C;
};
