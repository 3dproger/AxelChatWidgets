import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from "react-i18next";
import { ContentView } from "./ContentView"
import { AuthorView } from "./AuthorView";
import { TimeView } from "./TimeView";
import { Message, MessageReply } from "../ProtocolInterfaces";
import CSS from "csstype";
import { AppContext } from '../Contexts/AppContext';

function isMessageAuthorVisible(message: Message) {
    if (message.markedAsDeleted || message.deletedOnPlatform) {
        return false;
    }

    return true;
}

function getAuthorContent(message: Message) {
    if (!isMessageAuthorVisible(message)) {
        return <></>
    }

    return (<>
        <AuthorView message={message}/>

        {message.multiline ?
            (
                <br/>
            ) :
            (
                <span className="authorMessageContentSeparator"></span>
            )
        }
    </>)
}

function getMessageExtraStyle(message: Message) : object {
    if (!message) {
        return {};
    }

    const style = message.bodyStyle;

    let r : CSS.Properties = {};

    if (style.backgroundColor) {
        r.backgroundColor = style.backgroundColor
    }

    if (style.borderColor) {
        r.borderWidth = "2px";
        r.borderStyle = "solid";
        r.borderColor = style.borderColor;
    }

    return r
}

function ReplyView({ reply }: { reply: MessageReply }) {
    const { url } = reply;
    // An empty preview is intentional. Only older servers need the original contents.
    const contents = reply.preview ?? reply.contents;
    const legacyText = reply.preview == null && !contents?.length ? reply.text : null;
    return (
        <>
            <span className="reply">
                {url ? <a href={url} style={{ textDecoration: "none" }} onClick={event => {
                    event.preventDefault();
                    fetch(url).catch(() => { /* The desktop app may have closed. */ });
                }}>➦</a> : "➦"} {reply.name}{contents?.length || legacyText ? ": " : ""}
                {contents?.map((content, idx) => (
                    <ContentView key={idx} content={content} preview={reply.preview != null} />
                ))}
                {legacyText}
            </span>
            <br />
        </>
    );
}

function MessageExtraInfo({ message }: { message: Message }) {
    const { t } = useTranslation();
    return (
        <>
            {message.truncated && !message.markedAsDeleted && !message.deletedOnPlatform &&
                <><br/><span className="messageExtraInfo">({t("truncated")})</span></>}
            {message.edited && <span className="messageExtraInfo"> ({t("edited")})</span>}
        </>
    );
}

interface MessageViewProps {
    message: Message;
    hideTimeout: number;
}

export function MessageView({ message, hideTimeout }: MessageViewProps) {
    const appContext = useContext(AppContext);
    const messageStyle = appContext.settings.widgets.messages.style;
    const [needToHide, setNeedToHide] = useState<boolean>(false);

    useEffect(() => {
        if (hideTimeout > 0) {
            const timer = setTimeout(() => {
                setNeedToHide(true);
            }, hideTimeout);

            return () => clearTimeout(timer);
        }
    }, [hideTimeout]);

    if (!message) {
        return <span className="null_message">NULL_MESSAGE</span>;
    }

    const style = {
        ...messageStyle,
        ...getMessageExtraStyle(message),
    }

    const sideLineColor = message.bodyStyle.sideLineColor || "transparent";

    let className = "message";
    
    if (needToHide) {
        className += " fade-out";
    }
    else {
        className += " fade-in";
    }

    return (
        <span
            className={className}
            style={style}>

            <span
                className="messageSideLine"
                style={{backgroundColor: sideLineColor}}/>
            
            <TimeView timeIso={message.publishedAt}/>

            {getAuthorContent(message)}

            <span className="messageContents">
                {message.reply && !message.markedAsDeleted && !message.deletedOnPlatform &&
                    <ReplyView reply={message.reply} />}
                {message.contents.map((content, idx) => (
                    <ContentView key={`body-${idx}`} content={content} />
                ))}
                {(message.truncated || message.edited) && <MessageExtraInfo message={message} />}
            </span>
        </span>
    );
}
