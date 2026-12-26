import {jest} from '@jest/globals';
jest.mock('./src/features/tasks/services/widgetBridge', () => ({
  updateTasksWidget: jest.fn(),
}));
