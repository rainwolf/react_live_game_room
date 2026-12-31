import React, {useEffect, useRef} from 'react';
import {watch} from '../ui/nameEffects';

/** A player name that plays its owner's effect each time it scrolls into view. */
const NameEffect = ({effect, children}) => {
   const ref = useRef(null);
   // children is the name: a seat keeps this element when someone else sits down
   useEffect(() => watch(ref.current, effect), [effect, children]);
   return <span ref={ref}>{children}</span>;
};

export default NameEffect;
