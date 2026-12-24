import { OwnerRepository } from './repositories/owner.repository.js';
import { OwnerService } from './services/owner.service.js';
import { OwnerController } from './controllers/owner.controller.js';
import { ownerRouter } from './routes/owner.routes.js';

const ownerRepo = new OwnerRepository();
const ownerService = new OwnerService(ownerRepo);
const ownerController = new OwnerController(ownerService);

export { ownerRouter, ownerController, ownerService, ownerRepo };
