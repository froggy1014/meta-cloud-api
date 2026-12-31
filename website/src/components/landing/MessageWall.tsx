import type { ReactNode } from 'react';
import { CallPermissionBubble } from '@/components/ui/whatsapp/call-permission';
import { CarouselTemplate } from '@/components/ui/whatsapp/carousel-template';
import { ChatBubble } from '@/components/ui/whatsapp/chat-bubble';
import { ContactBubble } from '@/components/ui/whatsapp/contact-bubble';
import { ImageBubble } from '@/components/ui/whatsapp/image-bubble';
import { ListMessageBubble } from '@/components/ui/whatsapp/list-message-bubble';
import { LocationBubble } from '@/components/ui/whatsapp/location-bubble';
import { MessageBubble } from '@/components/ui/whatsapp/message-bubble';
import { TemplateBubble } from '@/components/ui/whatsapp/template-bubble';
import { TypingIndicator } from '@/components/ui/whatsapp/typing-indicator';

const photo = (name: string) => `/demo/${name}.webp`;

/** Every bubble here is a wa-ui component, labelled with the SDK method that sends it. */
const messages: [method: string, bubble: ReactNode][] = [
    [
        'template',
        <TemplateBubble
            key="template"
            header={{ type: 'image', imageUrl: photo('espresso') }}
            body="Your tenth coffee is on us this week."
            footer="Reply STOP to opt out"
            timestamp="8:15"
            buttons={[{ type: 'copy_code', label: 'Copy code', code: 'TENTH' }]}
        />,
    ],
    ['showTypingIndicator', <TypingIndicator key="typing" />],
    [
        'contacts',
        <ContactBubble
            key="contacts"
            contacts={[{ name: 'Harbour Road desk', company: 'Vale Clinic' }]}
            timestamp="9:41"
        />,
    ],
    [
        'image',
        <ImageBubble
            key="image"
            src={photo('bouquet')}
            alt="A florist holding a wrapped bouquet of lilies and orchids"
            caption="Fresh this morning: lilies and orchids."
            timestamp="11:20"
        />,
    ],
    [
        'interactiveList',
        <ListMessageBubble
            key="list"
            body="Which time works for you?"
            buttonLabel="See times"
            sections={[{ title: 'Friday', rows: [{ title: '18:00' }, { title: '20:30' }, { title: '21:00' }] }]}
            timestamp="19:04"
        />,
    ],
    [
        'reaction',
        <MessageBubble key="reaction" variant="outgoing" reactions={[{ emoji: '👍' }]}>
            <ChatBubble variant="outgoing" timestamp="18:48" status="read" showTail>
                Leave it at my door
            </ChatBubble>
        </MessageBubble>,
    ],
    [
        'location',
        <LocationBubble
            key="location"
            name="Courier"
            address="1.2 km away"
            latitude={37.5512}
            longitude={126.9882}
            mapImageUrl="/demo/map.svg"
            timestamp="18:49"
        />,
    ],
    ['interactive', <CallPermissionBubble key="call" bizName="Vale Clinic" timestamp="9:32" />],
    [
        'interactiveCarousel',
        <CarouselTemplate
            key="carousel"
            body="Two tables left this weekend."
            cards={[
                { imageUrl: photo('restaurant'), body: 'Saturday, 20:00', buttons: [] },
                { imageUrl: photo('espresso'), body: 'Sunday, 10:30', buttons: [] },
            ]}
        />,
    ],
];

export default function MessageWall() {
    return (
        <ul className="wa-wall">
            {messages.map(([method, bubble]) => (
                <li key={method}>
                    {bubble}
                    <a href="/api/messages/">
                        <code>wa.messages.{method}()</code>
                    </a>
                </li>
            ))}
        </ul>
    );
}
