import { act, fireEvent, render, screen, within } from "@testing-library/react";
import i18n from "../i18n";
import { Message, MessageContent, MessageReply } from "../ProtocolInterfaces";
import { MessageView } from "./MessageView";
import { MessagesListView } from "./MessagesListView";

const style = { color: "#a9a9a9", "font-size": "small" };

function text(value: string): MessageContent {
    return { type: "text", htmlClassName: "text", data: { text: value }, style };
}

function replyView(reply: Partial<MessageReply>, deleted = false, flags: Partial<Message> = {}) {
    const visible = { public: true, private: true };
    const message: Message = {
        id: "answer", eventType: "Message", visible, multiline: true, edited: false,
        author: {
            id: "bob", name: "Bob", avatar: "/avatar", pageUrl: "", color: "white", customBackgroundColor: "",
            serviceId: "test", serviceBadge: "/badge", preventCropAvatar: false, visible,
            leftTags: [], rightTags: [], leftBadges: [], rightBadges: [],
        },
        customAuthorAvatarUrl: "",
        customAuthorName: "",
        bodyStyle: {},
        contents: [text("Answer")],
        reply: { name: "Alice", text: null, userId: null, messageId: null, user: null, ...reply },
        markedAsDeleted: deleted,
        deletedOnPlatform: false, raw: null, rawType: "null", receivedAt: "",
        publishedAt: "2026-01-01T00:00:00Z",
        ...flags,
    };
    return <MessageView message={message} hideTimeout={0} />;
}

test("the reply arrow requests the original in AxelChat without navigating the widget", () => {
    const previousFetch = window.fetch;
    const request = jest.fn().mockResolvedValue({});
    window.fetch = request;
    try {
        const path = "/custom/path/a%2Fb%20%25%3F%23";
        const { rerender } = render(replyView({ url: path }));
        const arrow = screen.getByRole("link", { name: "➦" });
        expect(arrow).toHaveAttribute("href", path);
        expect(arrow.style.textDecoration).toBe("none");
        expect(request).not.toHaveBeenCalled();
        expect(fireEvent.click(arrow)).toBe(false);
        expect(request).toHaveBeenCalledWith(path);
        rerender(replyView({ url: "relative/path" }));
        expect(screen.getByRole("link", { name: "➦" })).toHaveAttribute("href", "relative/path");
        for (const url of [undefined, null, ""]) {
            rerender(replyView({ messageId: "known", url }));
            expect(screen.queryByRole("link", { name: "➦" })).toBeNull();
        }
    } finally {
        window.fetch = previousFetch;
    }
});

test("translates the connected status while the chat is empty", async () => {
    render(<MessagesListView messages={[]} />);
    expect(screen.getByText("AxelChat is connected!")).toBeInTheDocument();
    await act(async () => { await i18n.changeLanguage("ru-RU"); });
    expect(screen.getByText("AxelChat подключён!")).toBeInTheDocument();
    await act(async () => { await i18n.changeLanguage("en"); });
});

test("updates edited and truncated labels when the app language changes", async () => {
    const flags = { edited: true, truncated: true };
    const { rerender } = render(replyView({}, false, flags));
    expect(screen.getByText("(truncated)", { selector: "br + .messageExtraInfo" })).toBeInTheDocument();
    expect(screen.getByText("(edited)")).toHaveClass("messageExtraInfo");
    await act(async () => { await i18n.changeLanguage("ru-RU"); });
    expect(screen.getByText("(обрезано)")).toHaveClass("messageExtraInfo");
    expect(screen.getByText("(изменено)")).toHaveClass("messageExtraInfo");
    rerender(replyView({}, false, { ...flags, truncated: false }));
    expect(screen.queryByText("(обрезано)")).not.toBeInTheDocument();
    rerender(replyView({}, true, flags));
    expect(screen.queryByText("(обрезано)")).not.toBeInTheDocument();
    await act(async () => { await i18n.changeLanguage("en"); });
});

test.each([
    ["zh-CN", "已编辑", "已截断"],
    ["zh-TW", "已編輯", "已截斷"],
    ["zh-Hant", "已編輯", "已截斷"],
    ["pt-BR", "editado", "truncado"],
    ["unknown", "edited", "truncated"],
])("resolves message labels for %s", (locale, edited, truncated) => {
    const t = i18n.getFixedT(locale);
    expect(t("edited")).toBe(edited);
    expect(t("truncated")).toBe(truncated);
});

test.each(["ar", "cs", "fi", "hi", "isv-Cyrl", "isv-Latn", "nl", "ro", "uk"])(
    "falls back to English for debug-only locale %s",
    locale => {
        const t = i18n.getFixedT(locale);
        expect(t("edited")).toBe("edited");
        expect(t("truncated")).toBe("truncated");
    }
);

test("applies text decoration to text and links without changing default links", () => {
    const preview: MessageContent[] = [
        { ...text("word"), style: { "text-decoration": "underline" } },
        { type: "hyperlink", htmlClassName: "hyperlinkContent", style,
          data: { text: "regular", url: "https://example.com" } },
        { type: "hyperlink", htmlClassName: "hyperlinkContent", style: { "text-decoration": "none" },
          data: { text: "plain", url: "https://example.com" } },
    ];
    render(replyView({ url: "/original", preview }));
    expect(screen.getByText("word").style.textDecoration).toBe("underline");
    expect(screen.getByRole("link", { name: "regular" }).style.textDecoration).toBe("");
    expect(screen.getByRole("link", { name: "plain" }).style.textDecoration).toBe("none");
});

test("uses the supplied preview once and keeps the ellipsis outside the link", () => {
    const preview: MessageContent[] = [
        text("Read "),
        { type: "hyperlink", htmlClassName: "hyperlinkContent", style,
          data: { text: "more", url: "https://example.com/full" } },
        text("..."),
    ];
    render(replyView({ preview, contents: [text("original")], text: "legacy" }));
    const reply = screen.getByText(/^➦ Alice/);
    expect(reply.textContent).toBe("➦ Alice: Read more...");
    const link = within(reply).getByRole("link", { name: "more" });
    expect(link).toHaveAttribute("href", "https://example.com/full");
    expect(link.style.color).toBe("");
    expect(within(reply).getByText("Read").style.fontSize).toBe("small");
    expect(screen.getByText("Answer")).toBeInTheDocument();
    expect(screen.queryByText("original")).not.toBeInTheDocument();
});

test("preserves formatted HTML, proxied URLs, image sizes and spacing from the preview", () => {
    const imageStyle = { ...style, "--image-brightness": 0.65 };
    const preview: MessageContent[] = [
        { type: "html", htmlClassName: "htmlContent", style: imageStyle,
          data: { html: '<b>Hi</b><img src="/media?img" alt="Sun" width="12" height="12">' } },
        text(" "),
        { type: "image", htmlClassName: "imageContent EmoteSizeType", style: imageStyle,
          data: { url: "/media?emote", height: 16 } },
        text(" "),
        { type: "image", htmlClassName: "imageContent StickerSizeType", style,
          data: { url: "/resources?sticker", height: 50 } },
        { type: "image", htmlClassName: "imageContent AnySizeType", style: { ...style, "--image-scale": 0.7 },
          data: { url: "/media?large" } },
        text("end"),
    ];
    render(replyView({ preview }));
    const reply = screen.getByText(/^➦ Alice/);
    expect(reply.textContent).toBe("➦ Alice: Hi  end");
    expect(within(reply).getByText("Hi", { selector: "b" })).toBeInTheDocument();
    expect(within(reply).getByRole("img", { name: "Sun" })).toHaveAttribute("width", "12");
    const [emote, sticker, large] = within(reply).getAllByRole("presentation");
    const spaces = within(reply).getAllByText(" ", { normalizer: value => value });
    expect(spaces).toHaveLength(2);
    expect(within(reply).getByText("", { selector: ".text + .EmoteSizeType" })).toBe(emote);
    expect(within(reply).getByText("", { selector: ".EmoteSizeType + .text" })).toBe(spaces[1]);
    expect(within(reply).getByText("", { selector: ".StickerSizeType + .AnySizeType" })).toBe(large);
    expect(emote.style.getPropertyValue("--image-brightness")).toBe("0.65");
    expect(within(reply).getByText("", { selector: ".htmlContent" }).style.getPropertyValue("--image-brightness")).toBe("0.65");
    expect(sticker.style.getPropertyValue("--image-brightness")).toBe("");
    expect(emote).toHaveAttribute("src", "/media?emote");
    expect(emote.style.height).toBe("16px");
    expect(sticker.style.height).toBe("50px");
    expect(large.style.getPropertyValue("--image-scale")).toBe("0.7");
    expect(large.style.height).toBe("");
});

test("supports old servers and respects an empty preview on updates", () => {
    const legacy = { text: "<b>old</b>", contents: [text("original")] };
    const { rerender } = render(replyView(legacy));
    expect(screen.getByText(/^➦ Alice/).textContent).toBe("➦ Alice: original");
    rerender(replyView({ text: legacy.text }));
    expect(screen.getByText("➦ Alice: <b>old</b>")).toBeInTheDocument();
    rerender(replyView({ ...legacy, preview: [] }));
    expect(screen.getByText(/^➦ Alice/).textContent).toBe("➦ Alice");
    rerender(replyView({ preview: [text("removed")] }, true));
    expect(screen.queryByText(/^➦ Alice/)).not.toBeInTheDocument();
});
