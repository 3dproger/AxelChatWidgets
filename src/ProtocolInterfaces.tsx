import CSS from "csstype";

export interface MessageUserTag {
  readonly text: string;
  readonly backgroundColor: CSS.DataType.Color;
  readonly textColor: CSS.DataType.Color;
}

export interface MessageUser {
    readonly id: string;
    readonly name: string;
    readonly avatar: string;
    readonly pageUrl: string;
    readonly color: CSS.DataType.Color;
    readonly customBackgroundColor: CSS.DataType.Color;
    readonly leftBadges: string[];
    readonly rightBadges: string[];
    readonly leftTags: MessageUserTag[];
    readonly rightTags: MessageUserTag[];
    readonly serviceBadge: string;
    readonly serviceId: string;
    readonly preventCropAvatar: boolean;
    readonly visible: {
        readonly public: boolean;
        readonly private: boolean;
    };
}

export interface MessageContentData {
    readonly text?: string;
    readonly url?: string;
    readonly html?: string;
    readonly height?: number;
}

export interface MessageContent {
    readonly type: "text" | "image" | "hyperlink" | "html";
    readonly htmlClassName: string;
    readonly data: MessageContentData;
    readonly style: CSS.PropertiesHyphen & {
        readonly "--image-scale"?: number;
        readonly "--image-brightness"?: number;
    };
}

export interface MessageReply {
    readonly name: string;
    readonly text: string | null;
    readonly contents?: MessageContent[];
    readonly preview?: MessageContent[];
    readonly userId: string | null;
    readonly messageId: string | null;
    readonly url?: string | null;
    readonly user: MessageUser | null;
}

export interface Message {
    readonly id: string;
    author: MessageUser;
    readonly contents: MessageContent[];
    readonly customAuthorAvatarUrl: string;
    readonly customAuthorName: string;
    readonly deletedOnPlatform: boolean;
    readonly edited: boolean;
    readonly truncated?: boolean;
    readonly eventType: "Message";
    readonly bodyStyle: {
        readonly backgroundColor?: CSS.DataType.Color;
        readonly borderColor?: CSS.DataType.Color;
        readonly sideLineColor?: CSS.DataType.Color;
    };
    readonly visible: {
        readonly public: boolean;
        readonly private: boolean;
    };
    readonly markedAsDeleted: boolean;
    readonly multiline: boolean;
    readonly publishedAt: string;
    readonly receivedAt: string;
    readonly raw: any;
    readonly rawType: string;
    readonly reply: MessageReply | null;
}

export interface ProtocolMessage {
    type: string;
    data: any;
}

export interface GenericMessagesMessageData {
    messages: Message[];
}

export interface UserUpdatedData {
    readonly user: MessageUser;
}
