import { Message } from "../ProtocolInterfaces";
import { MessagesListView } from "./MessagesListView";
import { PlatformStateListView } from "../States/PlatformStateListView";

interface MessagesListWithStateViewProps {
    messages: Message[];
}

export function MessagesListWithStateView({messages}: MessagesListWithStateViewProps) {
    return (
        <div>
            <MessagesListView messages={messages}/>
            <br/>
            <PlatformStateListView/>
        </div>
    );
}
