(()=>{"use strict";
const rooms=Object.freeze({
 "5":Object.freeze({id:"c1000000-0000-4000-8000-000000000005",slug:"general"}),
 "6":Object.freeze({id:"c1000000-0000-4000-8000-000000000006",slug:"life"}),
 "7":Object.freeze({id:"c1000000-0000-4000-8000-000000000007",slug:"creativity"}),
 "8":Object.freeze({id:"c1000000-0000-4000-8000-000000000008",slug:"wellness"})
});
window.RunluChatRooms=Object.freeze({get:key=>Object.hasOwn(rooms,key)?rooms[key]:null});
})();
