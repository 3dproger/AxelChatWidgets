import { ArrowDownOutlined } from "@ant-design/icons";
import { FloatButton } from "antd";
import { useCallback, useEffect, useRef, useState } from "react";

interface ScrollableContainerProps {
    children: React.ReactNode;
    maxHeight?: string;
    autoscrollEnabledInitially?: boolean;
}

export function AutoscrollableContainer({ children, maxHeight, autoscrollEnabledInitially }: ScrollableContainerProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [autoscrollEnabled, setAutoscrollEnabled] = useState<boolean>(autoscrollEnabledInitially ?? true);
    const [lastElement, setLastElement] = useState<HTMLDivElement | null>();

    const scrollToBottomIfEnabled = useCallback((force: boolean) => {
        if (!force && !autoscrollEnabled) {
            return;
        }

        if (lastElement) {
            lastElement.scrollIntoView({ behavior: "smooth" });
        }
        else {
            console.warn("No last element")
        }
    }, [autoscrollEnabled, lastElement]);

    useEffect(() => {
        scrollToBottomIfEnabled(false);
    }, [lastElement, autoscrollEnabled, children, scrollToBottomIfEnabled]);

    const style: React.CSSProperties = {
        maxHeight: maxHeight,
    };

    return (
        <div
            ref={containerRef}
            style={style}
            >
            {children}

            <div
                style={{ float: "left", clear: "both" }}
                ref={(element) => {
                    setLastElement(element);
                }}
            />

            {!autoscrollEnabled && 
                <FloatButton onClick={() => {setAutoscrollEnabled(true);}} icon={<ArrowDownOutlined />} type="primary" style={{ insetInlineEnd: "50%" }} />
            }
        </div>
    );
};
