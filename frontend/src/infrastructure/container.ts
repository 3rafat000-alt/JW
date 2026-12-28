import { CheckHandoffStatus, RequestHandoff, ResumeChatSession, SendChatMessage, StartChatSession } from "@/application/chat/ChatUseCases";
import { GetPublicConfig } from "@/application/config/GetPublicConfig";
import { GetWhatsappStatus } from "@/application/config/GetWhatsappStatus";
import { AttributionTracker } from "@/application/tracking/AttributionTracker";
import { ConsentManager } from "@/application/tracking/ConsentManager";
import { LocationSharer } from "@/application/tracking/LocationSharer";
import { PresenceTracker } from "@/application/tracking/PresenceTracker";
import { VisitorLocation } from "@/application/tracking/VisitorLocation";
import { VisitorProfileStore } from "@/application/tracking/VisitorProfile";
import { LaravelChatRepository } from "@/infrastructure/api/LaravelChatRepository";
import { LaravelPublicConfigRepository } from "@/infrastructure/api/LaravelPublicConfigRepository";
import { GtmTrackingGateway } from "@/infrastructure/analytics/GtmTrackingGateway";
import { HttpClient } from "@/infrastructure/http/HttpClient";
import { BrowserStorage } from "@/infrastructure/storage/BrowserStorage";
import { LocalConsentRepository } from "@/infrastructure/storage/LocalConsentRepository";

/** جذر التركيب (Composition Root): المكان الوحيد الذي تُربط فيه الواجهات بالتطبيقات. */
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

export const storage = new BrowserStorage();
export const consentRepository = new LocalConsentRepository(storage);
export const trackingGateway = new GtmTrackingGateway();
export const httpClient = new HttpClient(API_BASE_URL);

const publicConfigRepository = new LaravelPublicConfigRepository(httpClient);
const chatRepository = new LaravelChatRepository(httpClient);

export const attributionTracker = new AttributionTracker(storage, trackingGateway, API_BASE_URL, () => consentRepository.get());
export const consentManager = new ConsentManager(consentRepository, trackingGateway, attributionTracker);
export const visitorLocation = new VisitorLocation(storage);
export const visitorProfile = new VisitorProfileStore(storage);
export const presenceTracker = new PresenceTracker(API_BASE_URL, storage);
/** يطلب الموقع الجغرافي التقريبي ويُسجّله حدثًا منسوبًا للمحادثة الحالية. */
export const locationSharer = new LocationSharer((params) => attributionTracker.track("geolocation", params));
export const getPublicConfig = new GetPublicConfig(publicConfigRepository);
export const getWhatsappStatus = new GetWhatsappStatus(publicConfigRepository);
export const chatUseCases = {
  start: new StartChatSession(chatRepository),
  resume: new ResumeChatSession(chatRepository),
  send: new SendChatMessage(chatRepository),
  handoff: new RequestHandoff(chatRepository),
  handoffStatus: new CheckHandoffStatus(chatRepository),
};
