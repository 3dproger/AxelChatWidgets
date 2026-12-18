import { MessageContent } from "../ProtocolInterfaces"

interface ContentViewProps {
    content: MessageContent;
    preview?: boolean;
}

export function ContentView({ content, preview = false }: ContentViewProps) {
    if (!content) {
        return <span>null</span>;
    }

    const type = content.type;
    const className = content.htmlClassName;
    const data = content.data;
    // The protocol uses CSS property names, React expects camelCase.
    const {
        "font-size": fontSize, "font-weight": fontWeight, "font-style": fontStyle,
        "background-color": backgroundColor, ...other
    } = content.style ?? {};
    const style = { ...other, fontSize, fontWeight, fontStyle, backgroundColor };

    if (type === "text") {
        const text = data.text;
        return <span className={className} style={{...style, "whiteSpace": "pre-line" }}>{text}</span>;
    }
    else if (type === "image") {
        const space = preview && data.needSpaces ? " " : "";
        if (preview && data.height) {
            style.height = `${data.height}px`;
        }
        return <>{space}<img className={className} style={style} alt="" src={data.url} />{space}</>;
    }
    else if (type === "hyperlink") {
        const space = !preview || data.needSpaces ? " " : "";
        if (preview) {
            // The chat's link color takes precedence over the gray quote text.
            delete style.color;
        }
        return (
            <span>{space}<a className={className} style={{ ...style, whiteSpace: "pre-line" }} href={data.url}>
                <span>{data.text}</span>
            </a>{space}</span>
        );
    }
    else if (type === "html") {
        return <span className={className} style={style} dangerouslySetInnerHTML={{__html: data.html ?? "HTML_IS_NULL"}}/>
    }

    return <div>Unknown content type '{type}'</div>;
}
